import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from '@microsoft/signalr';
import {
  REALTIME_HUB_METHODS,
  REALTIME_HUB_PATH,
} from '@/core/realtime/realtime-contracts';
import { useRealtimeStore } from '@/core/realtime/use-realtime-store';
import { RUNTIME_CONFIG, useMockDomainApis } from '@/core/utils/env';
import { readAccessToken } from '@/core/utils/http-client';

export type RealtimeEventHandler = (payload: unknown, target: string) => void;

export interface RealtimeConnectContext {
  tenantId: string;
  language: string;
  effectiveUserId: string;
}

/**
 * Framework-agnostic singleton managing the single SignalR Hub connection at
 * `/api/v1/realtime/hub` (or an in-process mock event bus when `useMockApi=true`).
 */
class RealtimeHubManager {
  private connection: HubConnection | null = null;
  private activeContextKey: string | null = null;
  private listenersByTarget = new Map<string, Set<RealtimeEventHandler>>();
  private boundTargets = new Set<string>();
  private joinedChannels = new Map<string, number>();
  private connectEpoch = 0;

  subscribe(targetOrTargets: string | readonly string[], handler: RealtimeEventHandler): () => void {
    const targets = Array.isArray(targetOrTargets) ? targetOrTargets : [targetOrTargets];
    for (const target of targets) {
      let set = this.listenersByTarget.get(target);
      if (!set) {
        set = new Set();
        this.listenersByTarget.set(target, set);
      }
      set.add(handler);
      this.ensureTargetBound(target);
    }

    return () => {
      for (const target of targets) {
        const set = this.listenersByTarget.get(target);
        if (!set) continue;
        set.delete(handler);
        if (set.size === 0) {
          this.listenersByTarget.delete(target);
        }
      }
    };
  }

  emitMock(target: string, payload: unknown): void {
    this.dispatch(target, payload);
  }

  async connect(ctx: RealtimeConnectContext): Promise<void> {
    const contextKey = `${ctx.tenantId}:${ctx.effectiveUserId}:${ctx.language}`;
    if (this.activeContextKey === contextKey && (this.connection || useMockDomainApis())) {
      return;
    }

    await this.disconnect();

    const epoch = ++this.connectEpoch;
    this.activeContextKey = contextKey;

    if (useMockDomainApis()) {
      useRealtimeStore.getState().setConnectionState('connected', null);
      return;
    }

    const base = RUNTIME_CONFIG.apiBaseUrl.replace(/\/+$/, '');
    const hubBase = `${base}${REALTIME_HUB_PATH}`;
    const url = ctx.tenantId
      ? `${hubBase}?tenantId=${encodeURIComponent(ctx.tenantId)}`
      : hubBase;

    const headers: Record<string, string> = {
      'Accept-Language': ctx.language || 'en',
      'X-Client': 'buzmag-shell',
    };
    if (ctx.tenantId) {
      headers['X-Tenant-ID'] = ctx.tenantId;
    }

    const connection = new HubConnectionBuilder()
      .withUrl(url, {
        accessTokenFactory: () => readAccessToken() ?? '',
        headers,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(import.meta.env.DEV ? LogLevel.Warning : LogLevel.Error)
      .build();

    this.connection = connection;
    this.boundTargets.clear();

    for (const target of this.listenersByTarget.keys()) {
      this.ensureTargetBound(target);
    }

    connection.onreconnecting((err) => {
      if (this.connectEpoch !== epoch) return;
      useRealtimeStore.getState().setConnectionState('reconnecting', err?.message ?? null);
    });

    connection.onreconnected(() => {
      if (this.connectEpoch !== epoch) return;
      useRealtimeStore.getState().setConnectionState('connected', null);
      void this.rejoinTrackedChannels();
    });

    connection.onclose((err) => {
      if (this.connectEpoch !== epoch) return;
      useRealtimeStore.getState().setConnectionState('disconnected', err?.message ?? null);
    });

    useRealtimeStore.getState().setConnectionState('connecting', null);

    try {
      await connection.start();
      if (this.connectEpoch !== epoch) {
        await connection.stop().catch(() => undefined);
        return;
      }
      useRealtimeStore.getState().setConnectionState('connected', null);
      await this.rejoinTrackedChannels();
    } catch (error) {
      if (this.connectEpoch !== epoch) return;
      const message = error instanceof Error ? error.message : 'Realtime connection failed';
      useRealtimeStore.getState().setConnectionState('disconnected', message);
    }
  }

  async disconnect(): Promise<void> {
    this.connectEpoch += 1;
    this.activeContextKey = null;
    this.boundTargets.clear();

    const current = this.connection;
    this.connection = null;
    if (current) {
      try {
        await current.stop();
      } catch {
        // Ignore stop errors during teardown/tenant switch
      }
    }
    useRealtimeStore.getState().setConnectionState('disconnected', null);
  }

  async invoke(methodName: string, ...args: unknown[]): Promise<boolean> {
    if (useMockDomainApis()) return true;
    const conn = this.connection;
    if (!conn || conn.state !== HubConnectionState.Connected) return false;
    try {
      await conn.invoke(methodName, ...args);
      return true;
    } catch {
      return false;
    }
  }

  joinChannel(channelId: string): void {
    if (!channelId) return;
    const prev = this.joinedChannels.get(channelId) ?? 0;
    this.joinedChannels.set(channelId, prev + 1);
    if (prev === 0) {
      void this.invoke(REALTIME_HUB_METHODS.joinChannel, channelId);
    }
  }

  leaveChannel(channelId: string): void {
    if (!channelId) return;
    const prev = this.joinedChannels.get(channelId) ?? 0;
    if (prev <= 1) {
      this.joinedChannels.delete(channelId);
      void this.invoke(REALTIME_HUB_METHODS.leaveChannel, channelId);
    } else {
      this.joinedChannels.set(channelId, prev - 1);
    }
  }

  private async rejoinTrackedChannels(): Promise<void> {
    for (const channelId of this.joinedChannels.keys()) {
      await this.invoke(REALTIME_HUB_METHODS.joinChannel, channelId);
    }
  }

  private ensureTargetBound(target: string): void {
    if (!this.connection || this.boundTargets.has(target)) return;
    this.boundTargets.add(target);
    this.connection.on(target, (payload: unknown) => {
      this.dispatch(target, payload);
    });
  }

  private dispatch(target: string, payload: unknown): void {
    const handlers = this.listenersByTarget.get(target);
    if (!handlers || handlers.size === 0) return;
    for (const handler of handlers) {
      try {
        handler(payload, target);
      } catch {
        // Isolate subscriber errors so one handler cannot crash the hub
      }
    }
  }
}

export const realtimeHub = new RealtimeHubManager();

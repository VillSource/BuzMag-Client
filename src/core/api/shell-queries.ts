import { queryOptions } from '@tanstack/react-query';
import type {
  AppLanguage,
  DemoRole,
  NotificationItem,
  SystemModulesResponse,
  TenantConfig,
  UserProfile,
} from '@/core/api/contracts';
import { getCurrentUserProfile } from '@/core/api/generated/clients/identity/getCurrentUserProfile';
import { httpClient, readOidcUserSnapshot } from '@/core/utils/http-client';
import { isOidcConfigured, RUNTIME_CONFIG } from '@/core/utils/env';
import {
  mockFetchNotifications,
  mockFetchSystemModules,
  mockFetchTenantConfig,
  mockFetchUserProfile,
} from '@/core/api/mock-backend';

export interface ShellQueryContext {
  tenantId: string;
  language: AppLanguage;
  role: DemoRole;
  impersonatedUserId: string | null;
}

/**
 * Query keys are always scoped by tenant (and the effective user) so a tenant
 * switch can never serve another tenant's cached bootstrap payload.
 */
export const shellQueryKeys = {
  all: ['shell'] as const,
  profile: (ctx: ShellQueryContext) =>
    ['shell', 'profile', ctx.tenantId, ctx.role, ctx.language, ctx.impersonatedUserId ?? 'self'] as const,
  tenant: (tenantId: string) => ['shell', 'tenant', tenantId] as const,
  modules: (tenantId: string, language: AppLanguage) => ['shell', 'modules', tenantId, language] as const,
  notifications: (tenantId: string, language: AppLanguage) =>
    ['shell', 'notifications', tenantId, language] as const,
};

async function loadProfile(ctx: ShellQueryContext): Promise<UserProfile> {
  if (RUNTIME_CONFIG.useMockApi) {
    const mock = await mockFetchUserProfile({
      tenantId: ctx.tenantId,
      language: ctx.language,
      role: ctx.role,
      impersonatedUserId: ctx.impersonatedUserId,
    });
    if (isOidcConfigured() && !ctx.impersonatedUserId) {
      const snap = readOidcUserSnapshot();
      try {
        const { data: realUser } = await getCurrentUserProfile();
        if (realUser?.id) {
          const fullName = [realUser.firstName, realUser.lastName]
            .filter(Boolean)
            .join(' ')
            .trim();
          return {
            ...mock,
            id: realUser.id,
            name: fullName || realUser.userName || realUser.email || snap.name || mock.name,
            email: realUser.email || snap.email || mock.email,
            avatarUrl: realUser.imageUrl ?? mock.avatarUrl,
          };
        }
      } catch {
        // Fall through to OIDC claims
      }
      if (snap.subject) {
        return {
          ...mock,
          id: snap.subject,
          name: snap.name || snap.email || mock.name,
          email: snap.email || mock.email,
        };
      }
    }
    return mock;
  }
  const { data } = await httpClient.get<UserProfile>('/api/user/profile');
  return data;
}

async function loadTenant(tenantId: string): Promise<TenantConfig> {
  if (RUNTIME_CONFIG.useMockApi) {
    return mockFetchTenantConfig(tenantId);
  }
  const { data } = await httpClient.get<TenantConfig>('/api/tenant/config');
  return data;
}

async function loadModules(tenantId: string, language: AppLanguage): Promise<SystemModulesResponse> {
  if (RUNTIME_CONFIG.useMockApi) {
    return mockFetchSystemModules(language);
  }
  const { data } = await httpClient.get<SystemModulesResponse>('/api/system/modules', {
    headers: { 'X-Tenant-ID': tenantId, 'Accept-Language': language },
  });
  return data;
}

async function loadNotifications(tenantId: string, language: AppLanguage): Promise<NotificationItem[]> {
  if (RUNTIME_CONFIG.useMockApi) {
    return mockFetchNotifications(tenantId, language);
  }
  const { data } = await httpClient.get<NotificationItem[]>('/api/notifications');
  return data;
}

export const userProfileQueryOptions = (ctx: ShellQueryContext) =>
  queryOptions({
    queryKey: shellQueryKeys.profile(ctx),
    queryFn: () => loadProfile(ctx),
    staleTime: 60_000,
    retry: 1,
  });

export const tenantConfigQueryOptions = (tenantId: string) =>
  queryOptions({
    queryKey: shellQueryKeys.tenant(tenantId),
    queryFn: () => loadTenant(tenantId),
    staleTime: 300_000,
    retry: 1,
  });

export const systemModulesQueryOptions = (tenantId: string, language: AppLanguage) =>
  queryOptions({
    queryKey: shellQueryKeys.modules(tenantId, language),
    queryFn: () => loadModules(tenantId, language),
    staleTime: 300_000,
    retry: 1,
  });

export const notificationsQueryOptions = (tenantId: string, language: AppLanguage) =>
  queryOptions({
    queryKey: shellQueryKeys.notifications(tenantId, language),
    queryFn: () => loadNotifications(tenantId, language),
    staleTime: 120_000,
    retry: 1,
  });

import type { PresenceEntry } from '@/core/realtime/realtime-contracts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapEnvelope(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  if ('data' in raw && raw.data !== undefined) return raw.data;
  if ('result' in raw && raw.result !== undefined) return raw.result;
  if ('value' in raw && raw.value !== undefined) return raw.value;
  return raw;
}

function pickString(record: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) return val;
  }
  return null;
}

function pickBoolean(record: Record<string, unknown>, ...keys: string[]): boolean | null {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') {
      if (val.toLowerCase() === 'true' || val.toLowerCase() === 'online') return true;
      if (val.toLowerCase() === 'false' || val.toLowerCase() === 'offline') return false;
    }
  }
  return null;
}

/**
 * Defensive normalizer for `GET /api/v1/realtime/presence?userIds=...`.
 * Supports boolean maps, object maps, ID arrays, and item arrays.
 */
export function normalizePresenceSnapshot(
  raw: unknown,
  requestedUserIds: readonly string[],
): Record<string, PresenceEntry> {
  const result: Record<string, PresenceEntry> = {};
  for (const id of requestedUserIds) {
    result[id] = { userId: id, isOnline: false, lastSeenAtUtc: null };
  }

  const payload = unwrapEnvelope(raw);
  if (!payload) return result;

  if (Array.isArray(payload)) {
    for (const item of payload) {
      if (typeof item === 'string') {
        result[item] = { userId: item, isOnline: true, lastSeenAtUtc: null };
        continue;
      }
      if (isRecord(item)) {
        const userId = pickString(item, 'userId', 'UserId', 'id', 'Id');
        if (!userId) continue;
        const isOnline =
          pickBoolean(item, 'isOnline', 'IsOnline', 'online', 'Online', 'status', 'Status') ?? true;
        const lastSeenAtUtc = pickString(item, 'lastSeenAtUtc', 'LastSeenAtUtc', 'lastSeenAt');
        result[userId] = { userId, isOnline, lastSeenAtUtc };
      }
    }
    return result;
  }

  if (isRecord(payload)) {
    const nestedArray =
      payload.items ?? payload.Items ?? payload.users ?? payload.Users ?? payload.onlineUserIds ?? payload.OnlineUserIds;
    if (Array.isArray(nestedArray)) {
      return normalizePresenceSnapshot(nestedArray, requestedUserIds);
    }

    const nestedMap = payload.statuses ?? payload.Statuses ?? payload.presence ?? payload.Presence;
    const sourceMap = isRecord(nestedMap) ? nestedMap : payload;

    for (const [key, val] of Object.entries(sourceMap)) {
      if (typeof val === 'boolean') {
        result[key] = { userId: key, isOnline: val, lastSeenAtUtc: null };
      } else if (isRecord(val)) {
        const userId = pickString(val, 'userId', 'UserId', 'id', 'Id') ?? key;
        const isOnline =
          pickBoolean(val, 'isOnline', 'IsOnline', 'online', 'Online', 'status', 'Status') ?? false;
        const lastSeenAtUtc = pickString(val, 'lastSeenAtUtc', 'LastSeenAtUtc', 'lastSeenAt');
        result[userId] = { userId, isOnline, lastSeenAtUtc };
      }
    }
  }

  return result;
}

export function normalizePresenceEvent(
  raw: unknown,
  eventTarget: string,
): PresenceEntry | null {
  if (typeof raw === 'string') {
    const online = !eventTarget.toLowerCase().includes('offline');
    return { userId: raw, isOnline: online, lastSeenAtUtc: null };
  }
  const payload = unwrapEnvelope(raw);
  if (!isRecord(payload)) return null;

  const userId = pickString(payload, 'userId', 'UserId', 'id', 'Id');
  if (!userId) return null;

  const explicitBool = pickBoolean(
    payload,
    'isOnline',
    'IsOnline',
    'online',
    'Online',
    'status',
    'Status',
  );
  const isOnline =
    explicitBool !== null ? explicitBool : !eventTarget.toLowerCase().includes('offline');
  const lastSeenAtUtc = pickString(payload, 'lastSeenAtUtc', 'LastSeenAtUtc', 'lastSeenAt');

  return { userId, isOnline, lastSeenAtUtc };
}

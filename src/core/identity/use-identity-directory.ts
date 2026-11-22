import { useCallback, useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { getUser } from '@/core/api/generated/clients/identity/getUser';
import { listUsers } from '@/core/api/generated/clients/identity/listUsers';
import { searchUsers } from '@/core/api/generated/clients/identity/searchUsers';
import { filterMockUsers, MOCK_IDENTITY_USERS } from '@/core/identity/identity-mock';
import {
  buildFallbackUser,
  mapUserDtoToResolvedUser,
  type ResolvedUser,
} from '@/core/identity/identity.types';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useMockDomainApis } from '@/core/utils/env';
import { initials as computeInitials } from '@/core/utils/format';

function useIdentityScope() {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const effectiveUserId = impersonatedUserId ?? userId;

  return useMemo(
    () => ({ tenantId, language, effectiveUserId }),
    [tenantId, language, effectiveUserId],
  );
}

/**
 * Seeds the tenant user directory using `searchUsers` (with `listUsers` fallback),
 * gracefully returning empty map on 403/network issues without throwing.
 */
export function useIdentityDirectoryQuery() {
  const scope = useIdentityScope();
  const currentUser = useShellConfigStore((state) => state.user);

  const query = useQuery({
    queryKey: [scope, { url: '/api/v1/identity/users/directory' }] as const,
    queryFn: async ({ signal }): Promise<Record<string, ResolvedUser>> => {
      if (useMockDomainApis()) {
        const map: Record<string, ResolvedUser> = {};
        for (const u of MOCK_IDENTITY_USERS) {
          map[u.id] = u;
        }
        return map;
      }

      const map: Record<string, ResolvedUser> = {};
      try {
        const res = await searchUsers({
          query: { PageNumber: 1, PageSize: 100, IsActive: true },
          signal,
        });
        const items = res.data?.items ?? [];
        for (const dto of items) {
          const mapped = mapUserDtoToResolvedUser(dto);
          if (mapped) map[mapped.id] = mapped;
        }
        if (Object.keys(map).length > 0) return map;
      } catch {
        // Fall through to listUsers or empty map
      }

      try {
        const listRes = await listUsers({ signal });
        for (const dto of listRes.data ?? []) {
          const mapped = mapUserDtoToResolvedUser(dto);
          if (mapped) map[mapped.id] = mapped;
        }
      } catch {
        // Caller may not hold directory-list permission; individual getUser handles missing IDs
      }

      return map;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const directoryMap = useMemo(() => {
    const merged: Record<string, ResolvedUser> = { ...(query.data ?? {}) };
    if (currentUser?.id) {
      merged[currentUser.id] = {
        id: currentUser.id,
        displayName: currentUser.name,
        userName: currentUser.email,
        firstName: null,
        lastName: null,
        email: currentUser.email,
        imageUrl: currentUser.avatarUrl ?? null,
        isActive: true,
        initials: computeInitials(currentUser.name) || 'ME',
        jobTitle: currentUser.jobTitle,
      };
    }
    if (currentUser?.impersonation?.userId) {
      const imp = currentUser.impersonation;
      merged[imp.userId] = {
        id: imp.userId,
        displayName: imp.userName,
        userName: imp.userEmail,
        firstName: null,
        lastName: null,
        email: imp.userEmail,
        imageUrl: null,
        isActive: true,
        initials: computeInitials(imp.userName) || 'IM',
        jobTitle: imp.jobTitle,
      };
    }
    return merged;
  }, [query.data, currentUser]);

  return { ...query, directoryMap };
}

/**
 * Resolves any list of `userIds` via the seeded directory + on-demand `GET /api/v1/identity/users/{id}`
 * for IDs not present in the directory. Always returns a guaranteed non-null `ResolvedUser`.
 */
export function useResolveUsers(userIds: readonly string[]) {
  const scope = useIdentityScope();
  const { directoryMap, isLoading: isDirectoryLoading } = useIdentityDirectoryQuery();

  const missingIds = useMemo(() => {
    const set = new Set<string>();
    for (const id of userIds) {
      const trimmed = id?.trim();
      if (trimmed && trimmed !== 'anonymous' && !directoryMap[trimmed]) {
        set.add(trimmed);
      }
    }
    return Array.from(set).sort();
  }, [userIds, directoryMap]);

  const missingQueries = useQueries({
    queries: missingIds.map((id) => ({
      queryKey: [scope, { url: '/api/v1/identity/users/:id', params: { id } }] as const,
      queryFn: async ({ signal }: { signal: AbortSignal }): Promise<ResolvedUser | null> => {
        if (useMockDomainApis()) {
          return MOCK_IDENTITY_USERS.find((u) => u.id === id) ?? buildFallbackUser(id);
        }
        try {
          const res = await getUser({ path: { id }, signal });
          return mapUserDtoToResolvedUser(res.data) ?? buildFallbackUser(id);
        } catch {
          return buildFallbackUser(id);
        }
      },
      staleTime: 10 * 60_000,
      retry: false,
      enabled: !isDirectoryLoading,
    })),
  });

  const usersById = useMemo(() => {
    const merged: Record<string, ResolvedUser> = { ...directoryMap };
    missingIds.forEach((id, index) => {
      const resolved = missingQueries[index]?.data;
      if (resolved) {
        merged[id] = resolved;
      }
    });
    return merged;
  }, [directoryMap, missingIds, missingQueries]);

  const getUserById = useCallback(
    (id: string): ResolvedUser => usersById[id] ?? buildFallbackUser(id),
    [usersById],
  );

  const isResolving =
    isDirectoryLoading || missingQueries.some((q) => q.isLoading);

  return { usersById, getUser: getUserById, isResolving };
}

/**
 * Search active tenant users for DM creation & channel member invites.
 */
export function useIdentityUserSearch(search: string, enabled = true) {
  const scope = useIdentityScope();
  const normalized = search.trim();

  return useQuery({
    queryKey: [
      scope,
      { url: '/api/v1/identity/users/search' },
      { Search: normalized || undefined, PageNumber: 1, PageSize: 25 },
    ] as const,
    queryFn: async ({ signal }): Promise<ResolvedUser[]> => {
      if (useMockDomainApis()) {
        return filterMockUsers(normalized);
      }

      const res = await searchUsers({
        query: {
          Search: normalized || undefined,
          IsActive: true,
          PageNumber: 1,
          PageSize: 25,
        },
        signal,
      });

      const items = res.data?.items ?? [];
      return items
        .map(mapUserDtoToResolvedUser)
        .filter((u): u is ResolvedUser => u !== null);
    },
    staleTime: 30_000,
    enabled,
  });
}

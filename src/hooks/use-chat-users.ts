import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import type { UserProfile } from "@/adapters/types"
import { listUsers } from "@/api/generated/clients/identity/listUsers"
import { listUsersQueryKey } from "@/api/generated/hooks/identity/useListUsers"
import type { UserDto } from "@/api/generated/types/UserDto"
import { useAuth } from "@/lib/auth"
import { computeInitials } from "@/lib/chat/chat-formatters"
import type { ChatUserSummary } from "@/lib/chat/chat-types"
import { usePresenceSnapshot } from "@/lib/realtime"
import i18n from "@/lib/i18n"

const EMPTY_USER_IDS: readonly string[] = []

function formatUserDtoName(dto: UserDto): string {
  const full = [dto.firstName, dto.lastName]
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(" ")
  if (full) {
    return full
  }
  return (
    dto.userName?.trim() || dto.email?.trim() || dto.id || i18n.t("chatUi.dynamic.fallbackUser")
  )
}

function mapUserDtoToSummary(
  dto: UserDto,
  onlineMap: Record<string, boolean>
): ChatUserSummary | null {
  const id = dto.id?.trim()
  if (!id) {
    return null
  }
  const name = formatUserDtoName(dto)
  return {
    id,
    name,
    userName: dto.userName?.trim() ?? null,
    email: dto.email?.trim() ?? null,
    initials: computeInitials(name),
    avatarUrl: dto.imageUrl?.trim() ?? null,
    online: Boolean(onlineMap[id]),
  }
}

function buildUserDirectoryMap(options: {
  dtos: UserDto[]
  onlineMap: Record<string, boolean>
  userProfile: UserProfile | null
  currentUserId: string
}): Map<string, ChatUserSummary> {
  const { dtos, onlineMap, userProfile, currentUserId } = options
  const map = new Map<string, ChatUserSummary>()
  for (const dto of dtos) {
    const mapped = mapUserDtoToSummary(dto, onlineMap)
    if (mapped) {
      map.set(mapped.id, mapped)
    }
  }
  if (userProfile && currentUserId && !map.has(currentUserId)) {
    map.set(currentUserId, {
      id: currentUserId,
      name: userProfile.name,
      userName: userProfile.email || null,
      email: userProfile.email || null,
      initials: userProfile.initials,
      avatarUrl: userProfile.avatarUrl ?? null,
      online: onlineMap[currentUserId] ?? true,
    })
  }
  return map
}

export function useTenantUsersDirectory(extraUserIds: readonly string[] = EMPTY_USER_IDS) {
  const { userProfile, isAuthenticated } = useAuth()
  const currentUserId = userProfile?.id ?? ""

  const usersQuery = useQuery({
    queryKey: listUsersQueryKey(),
    queryFn: () => listUsers({ throwOnError: true }).unwrap(),
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
    retry: 1,
  })

  const trackedIds = React.useMemo(() => {
    const ids = new Set<string>(extraUserIds.filter(Boolean))
    if (currentUserId) {
      ids.add(currentUserId)
    }
    for (const dto of usersQuery.data ?? []) {
      if (dto.id) {
        ids.add(dto.id)
      }
    }
    return [...ids]
  }, [currentUserId, extraUserIds, usersQuery.data])

  const onlineMap = usePresenceSnapshot(trackedIds)

  const directoryMap = React.useMemo(
    () =>
      buildUserDirectoryMap({
        dtos: usersQuery.data ?? [],
        onlineMap,
        userProfile,
        currentUserId,
      }),
    [currentUserId, onlineMap, userProfile, usersQuery.data]
  )

  const users = React.useMemo(
    () => [...directoryMap.values()].toSorted((a, b) => a.name.localeCompare(b.name)),
    [directoryMap]
  )

  const getUserSummary = React.useCallback(
    (userId: string, fallbackName?: string | null): ChatUserSummary => {
      const existing = directoryMap.get(userId)
      if (existing) {
        return existing
      }
      const shortId =
        userId.length > 8
          ? i18n.t("chatUi.dynamic.fallbackUserShortId", { id: userId.slice(0, 8) })
          : userId
      const resolvedName =
        fallbackName?.trim() || shortId || i18n.t("chatUi.dynamic.fallbackMember")
      return {
        id: userId,
        name: resolvedName,
        userName: null,
        email: null,
        initials: computeInitials(resolvedName),
        avatarUrl: null,
        online: Boolean(onlineMap[userId]),
      }
    },
    [directoryMap, onlineMap]
  )

  return React.useMemo(
    () => ({
      currentUserId,
      users,
      isLoadingUsers: usersQuery.isLoading,
      isUsersError: usersQuery.isError,
      refetchUsers: usersQuery.refetch,
      getUserSummary,
    }),
    [
      currentUserId,
      getUserSummary,
      users,
      usersQuery.isError,
      usersQuery.isLoading,
      usersQuery.refetch,
    ]
  )
}

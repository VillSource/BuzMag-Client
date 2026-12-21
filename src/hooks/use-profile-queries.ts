import * as React from "react"
import { useGetCurrentUserPermissions } from "@/api/generated/hooks/identity/useGetCurrentUserPermissions"
import { useGetCurrentUserProfile } from "@/api/generated/hooks/identity/useGetCurrentUserProfile"
import { useGetMySessions } from "@/api/generated/hooks/identity/useGetMySessions"
import { useGetMyTenantStatus } from "@/api/generated/hooks/tenants/useGetMyTenantStatus"
import { useAuth } from "@/lib/auth/auth-context"
import { buildMockErpProfile } from "@/lib/profile/profile-mock-data"
import { normalizeProfileIdentity } from "@/lib/profile/profile-parsers"
import type { ProfileViewModel } from "@/lib/profile/profile-types"

export function useProfileQueries() {
  const { userProfile } = useAuth()

  const profileQuery = useGetCurrentUserProfile()
  const sessionsQuery = useGetMySessions()
  const permissionsQuery = useGetCurrentUserPermissions()
  const tenantStatusQuery = useGetMyTenantStatus()

  const viewModel = React.useMemo<ProfileViewModel>(() => {
    const identity = normalizeProfileIdentity(profileQuery.data, userProfile)
    const erpMock = buildMockErpProfile({
      legalEntityName: tenantStatusQuery.data?.name,
      roleLabel: identity.roleLabel,
    })

    return {
      identity,
      rawUser: profileQuery.data,
      fallbackUser: userProfile,
      tenantStatus: tenantStatusQuery.data,
      sessions: sessionsQuery.data ?? [],
      permissions: permissionsQuery.data ?? [],
      erpMock,
      isUsingFallbackIdentity: !profileQuery.data && Boolean(userProfile),
    }
  }, [
    permissionsQuery.data,
    profileQuery.data,
    sessionsQuery.data,
    tenantStatusQuery.data,
    userProfile,
  ])

  const refetchAll = React.useCallback(() => {
    void profileQuery.refetch()
    void sessionsQuery.refetch()
    void permissionsQuery.refetch()
    void tenantStatusQuery.refetch()
  }, [permissionsQuery, profileQuery, sessionsQuery, tenantStatusQuery])

  return {
    viewModel,
    isLoadingProfile: profileQuery.isLoading,
    isProfileError: profileQuery.isError,
    isLoadingSessions: sessionsQuery.isLoading,
    isSessionsError: sessionsQuery.isError,
    isLoadingPermissions: permissionsQuery.isLoading,
    refetchAll,
  }
}

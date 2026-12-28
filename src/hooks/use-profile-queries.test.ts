// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { useAuthMock, useProfileMock, useSessionsMock, usePermissionsMock, useTenantStatusMock } =
  vi.hoisted(() => ({
    useAuthMock: vi.fn(),
    useProfileMock: vi.fn(),
    useSessionsMock: vi.fn(),
    usePermissionsMock: vi.fn(),
    useTenantStatusMock: vi.fn(),
  }))

vi.mock("@/lib/auth/auth-context", () => ({ useAuth: useAuthMock }))
vi.mock("@/api/generated/hooks/identity/useGetCurrentUserProfile", () => ({
  useGetCurrentUserProfile: useProfileMock,
}))
vi.mock("@/api/generated/hooks/identity/useGetMySessions", () => ({
  useGetMySessions: useSessionsMock,
}))
vi.mock("@/api/generated/hooks/identity/useGetCurrentUserPermissions", () => ({
  useGetCurrentUserPermissions: usePermissionsMock,
}))
vi.mock("@/api/generated/hooks/tenants/useGetMyTenantStatus", () => ({
  useGetMyTenantStatus: useTenantStatusMock,
}))

import { useProfileQueries } from "@/hooks/use-profile-queries"

describe("useProfileQueries", () => {
  const refetchProfile = vi.fn()
  const refetchSessions = vi.fn()
  const refetchPermissions = vi.fn()
  const refetchTenant = vi.fn()

  beforeEach(() => {
    refetchProfile.mockReset()
    refetchSessions.mockReset()
    refetchPermissions.mockReset()
    refetchTenant.mockReset()
    useAuthMock.mockReturnValue({
      userProfile: { id: "fallback-1", name: "Fallback User", email: "fb@example.com" },
    })
    useProfileMock.mockReturnValue({
      data: { id: "u-1", firstName: "Grace", lastName: "Hopper", email: "grace@example.com" },
      isLoading: false,
      isError: false,
      refetch: refetchProfile,
    })
    useSessionsMock.mockReturnValue({
      data: [{ id: "s-1" }],
      isLoading: false,
      isError: false,
      refetch: refetchSessions,
    })
    usePermissionsMock.mockReturnValue({
      data: ["users.read"],
      isLoading: true,
      refetch: refetchPermissions,
    })
    useTenantStatusMock.mockReturnValue({
      data: { name: "Acme Corp" },
      refetch: refetchTenant,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("builds viewModel from live queries and triggers refetchAll across all four queries", () => {
    const { result } = renderHook(() => useProfileQueries())

    expect(result.current.viewModel.isUsingFallbackIdentity).toBe(false)
    expect(result.current.viewModel.sessions).toHaveLength(1)
    expect(result.current.viewModel.permissions).toEqual(["users.read"])
    expect(result.current.viewModel.tenantStatus?.name).toBe("Acme Corp")
    expect(result.current.isLoadingPermissions).toBe(true)

    act(() => {
      result.current.refetchAll()
    })
    expect(refetchProfile).toHaveBeenCalledTimes(1)
    expect(refetchSessions).toHaveBeenCalledTimes(1)
    expect(refetchPermissions).toHaveBeenCalledTimes(1)
    expect(refetchTenant).toHaveBeenCalledTimes(1)
  })

  it("sets isUsingFallbackIdentity when profile query returns undefined and auth fallback exists", () => {
    useProfileMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: refetchProfile,
    })
    useSessionsMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: refetchSessions,
    })
    usePermissionsMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      refetch: refetchPermissions,
    })

    const { result } = renderHook(() => useProfileQueries())
    expect(result.current.viewModel.isUsingFallbackIdentity).toBe(true)
    expect(result.current.viewModel.sessions).toEqual([])
    expect(result.current.viewModel.permissions).toEqual([])
    expect(result.current.isProfileError).toBe(true)
    expect(result.current.isSessionsError).toBe(true)
  })
})

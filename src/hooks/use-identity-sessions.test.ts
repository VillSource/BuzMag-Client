// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getTenantSessionsQueryKey } from "@/api/generated/hooks/identity/useGetTenantSessions"
import { getUserSessionsQueryKey } from "@/api/generated/hooks/identity/useGetUserSessions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  useGetTenantSessionsMock,
  useGetUserSessionsMock,
  revokeOneMock,
  revokeAllMock,
  callbacks,
} = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  useGetTenantSessionsMock: vi.fn(),
  useGetUserSessionsMock: vi.fn(),
  revokeOneMock: vi.fn(),
  revokeAllMock: vi.fn(),
  callbacks: {} as Record<string, Record<string, (...args: unknown[]) => void>>,
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/identity/useGetTenantSessions", async (importOriginal) => {
  const actual = await importOriginal<typeof TenantSessionsMod>()
  return { ...actual, useGetTenantSessions: useGetTenantSessionsMock }
})
vi.mock("@/api/generated/hooks/identity/useGetUserSessions", async (importOriginal) => {
  const actual = await importOriginal<typeof UserSessionsMod>()
  return { ...actual, useGetUserSessions: useGetUserSessionsMock }
})
vi.mock("@/api/generated/hooks/identity/useAdminRevokeSession", () => ({
  useAdminRevokeSession: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.revokeOne = o.mutation
    return { mutateAsync: revokeOneMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useAdminRevokeAllSessions", () => ({
  useAdminRevokeAllSessions: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.revokeAll = o.mutation
    return { mutateAsync: revokeAllMock, isPending: false }
  },
}))

import type * as TenantSessionsMod from "@/api/generated/hooks/identity/useGetTenantSessions"
import type * as UserSessionsMod from "@/api/generated/hooks/identity/useGetUserSessions"
import {
  useIdentitySessionMutations,
  useTenantSessionsQuery,
  useUserSessionsDetailQuery,
} from "@/hooks/use-identity-sessions"

describe("use-identity-sessions", () => {
  const refetch = vi.fn()

  beforeEach(() => {
    toastAddMock.mockReset()
    refetch.mockReset()
    useGetTenantSessionsMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetUserSessionsMock.mockReset().mockReturnValue({
      data: [{ id: "s1" }, { id: "" }],
      isLoading: false,
      isError: false,
      refetch,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries tenant sessions and disables user session detail when userId is null", () => {
    renderHook(() =>
      useTenantSessionsQuery({
        pageNumber: 1,
        pageSize: 20,
        search: "  alice  ",
        includeInactive: true,
      })
    )
    expect(useGetTenantSessionsMock).toHaveBeenCalledWith({
      query: { pageNumber: 1, pageSize: 20, search: "alice", includeInactive: true },
    })

    const detail = renderHook(() => useUserSessionsDetailQuery(null))
    expect(useGetUserSessionsMock).toHaveBeenCalledWith(
      { path: { userId: "" } },
      { query: { enabled: false } }
    )
    expect(detail.result.current.sessions).toHaveLength(1)
    act(() => {
      detail.result.current.refetch()
    })
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("revokes one or all sessions, trims reason, invalidates caches, and toasts errors", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(getTenantSessionsQueryKey(), {})
    qc.setQueryData(getUserSessionsQueryKey({ path: { userId: "u1" } }), [])

    const { result } = renderHook(() => useIdentitySessionMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.revokeSession("u1", "s1")
      void result.current.revokeAllUserSessions("u1", "  compromised  ")
      void result.current.revokeAllUserSessions("u1", "   ")
      callbacks.revokeOne.onSuccess?.({}, { path: { userId: "u1" } })
      callbacks.revokeAll.onError?.(new Error("Server error"))
    })

    expect(revokeOneMock).toHaveBeenCalledWith({ path: { userId: "u1", sessionId: "s1" } })
    expect(revokeAllMock).toHaveBeenNthCalledWith(1, {
      path: { userId: "u1" },
      body: { userId: "u1", reason: "compromised" },
    })
    expect(revokeAllMock).toHaveBeenNthCalledWith(2, {
      path: { userId: "u1" },
      body: { userId: "u1", reason: null },
    })
    expect(qc.getQueryState(getTenantSessionsQueryKey())?.isInvalidated).toBe(true)
    expect(
      qc.getQueryState(getUserSessionsQueryKey({ path: { userId: "u1" } }))?.isInvalidated
    ).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Session revoked" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Revoke all failed" })
    )
  })
})

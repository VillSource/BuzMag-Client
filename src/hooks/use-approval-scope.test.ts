// @vitest-environment jsdom
import { cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { useAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
}))

vi.mock("@/lib/auth", () => ({
  useAuth: useAuthMock,
}))

import { useApprovalScope } from "@/hooks/use-approval-scope"

describe("useApprovalScope", () => {
  beforeEach(() => {
    useAuthMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("extracts tenantId and userId from authenticated profile claims", () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      userProfile: { id: "user-42" },
      user: { profile: { sub: "sub-99", tenant_id: "  acme  " } },
    })

    const { result } = renderHook(() => useApprovalScope())
    expect(result.current).toEqual({
      scope: { tenantId: "acme", userId: "user-42" },
      isReady: true,
    })
  })

  it("falls back through tenant claim keys and sub when userProfile.id is missing", () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      userProfile: null,
      user: { profile: { sub: "sub-7", tenant: "   ", tid: "tid-9" } },
    })

    const { result } = renderHook(() => useApprovalScope())
    expect(result.current).toEqual({
      scope: { tenantId: "tid-9", userId: "sub-7" },
      isReady: true,
    })
  })

  it("marks isReady false when unauthenticated or anonymous", () => {
    useAuthMock.mockReturnValue({
      isAuthenticated: false,
      userProfile: { id: "user-1" },
      user: { profile: { sub: "sub-1", tenant: "t1" } },
    })
    const unauth = renderHook(() => useApprovalScope())
    expect(unauth.result.current.isReady).toBe(false)
    unauth.unmount()

    useAuthMock.mockReturnValue({
      isAuthenticated: true,
      userProfile: null,
      user: undefined,
    })
    const anon = renderHook(() => useApprovalScope())
    expect(anon.result.current).toEqual({
      scope: { tenantId: "default", userId: "anonymous" },
      isReady: false,
    })
  })
})

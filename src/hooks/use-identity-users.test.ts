// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getUserGroupsQueryKey } from "@/api/generated/hooks/identity/useGetUserGroups"
import { getUserRolesQueryKey } from "@/api/generated/hooks/identity/useGetUserRoles"
import { listUsersQueryKey } from "@/api/generated/hooks/identity/useListUsers"
import { searchUsersQueryKey } from "@/api/generated/hooks/identity/useSearchUsers"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  useSearchUsersMock,
  useGetUserRolesMock,
  useGetUserGroupsMock,
  registerMock,
  toggleMock,
  confirmMock,
  deleteMock,
  assignMock,
  callbacks,
} = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  useSearchUsersMock: vi.fn(),
  useGetUserRolesMock: vi.fn(),
  useGetUserGroupsMock: vi.fn(),
  registerMock: vi.fn(),
  toggleMock: vi.fn(),
  confirmMock: vi.fn(),
  deleteMock: vi.fn(),
  assignMock: vi.fn(),
  callbacks: {} as Record<string, Record<string, (...args: unknown[]) => void>>,
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/identity/useSearchUsers", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchUsersMod>()
  return { ...actual, useSearchUsers: useSearchUsersMock }
})
vi.mock("@/api/generated/hooks/identity/useGetUserRoles", async (importOriginal) => {
  const actual = await importOriginal<typeof UserRolesMod>()
  return { ...actual, useGetUserRoles: useGetUserRolesMock }
})
vi.mock("@/api/generated/hooks/identity/useGetUserGroups", async (importOriginal) => {
  const actual = await importOriginal<typeof UserGroupsMod>()
  return { ...actual, useGetUserGroups: useGetUserGroupsMock }
})
vi.mock("@/api/generated/hooks/identity/useRegisterUser", () => ({
  useRegisterUser: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.register = o.mutation
    return { mutateAsync: registerMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useToggleUserStatus", () => ({
  useToggleUserStatus: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.toggle = o.mutation
    return { mutateAsync: toggleMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useAdminConfirmEmail", () => ({
  useAdminConfirmEmail: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.confirm = o.mutation
    return { mutateAsync: confirmMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useDeleteUser", () => ({
  useDeleteUser: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.delete = o.mutation
    return { mutateAsync: deleteMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useAssignUserRoles", () => ({
  useAssignUserRoles: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.assign = o.mutation
    return { mutateAsync: assignMock, isPending: false }
  },
}))

import type * as UserGroupsMod from "@/api/generated/hooks/identity/useGetUserGroups"
import type * as UserRolesMod from "@/api/generated/hooks/identity/useGetUserRoles"
import type * as SearchUsersMod from "@/api/generated/hooks/identity/useSearchUsers"
import {
  useIdentityUserDetailQueries,
  useIdentityUserMutations,
  useIdentityUsersQuery,
} from "@/hooks/use-identity-users"

describe("use-identity-users", () => {
  const refetchRoles = vi.fn()
  const refetchGroups = vi.fn()

  beforeEach(() => {
    toastAddMock.mockReset()
    refetchRoles.mockReset()
    refetchGroups.mockReset()
    useSearchUsersMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetUserRolesMock.mockReset().mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: refetchRoles,
    })
    useGetUserGroupsMock.mockReset().mockReturnValue({
      data: [{ id: "g1", name: "Admins" }],
      isLoading: false,
      isError: false,
      refetch: refetchGroups,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps user search filters correctly and disables detail queries when userId is null", () => {
    renderHook(() =>
      useIdentityUsersQuery({
        pageNumber: 1,
        pageSize: 10,
        search: "  bob  ",
        statusFilter: "active",
        emailFilter: "unverified",
        roleId: "role-1",
      })
    )
    expect(useSearchUsersMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 10,
        Search: "bob",
        IsActive: true,
        EmailConfirmed: false,
        RoleId: "role-1",
      },
    })

    renderHook(() =>
      useIdentityUsersQuery({
        pageNumber: 2,
        pageSize: 20,
        search: " ",
        statusFilter: "all",
        emailFilter: "all",
        roleId: "all",
      })
    )
    expect(useSearchUsersMock).toHaveBeenLastCalledWith({
      query: {
        PageNumber: 2,
        PageSize: 20,
        Search: undefined,
        IsActive: undefined,
        EmailConfirmed: undefined,
        RoleId: undefined,
      },
    })

    const detail = renderHook(() => useIdentityUserDetailQueries(null))
    expect(useGetUserRolesMock).toHaveBeenCalledWith(
      { path: { id: "" } },
      { query: { enabled: false } }
    )
    act(() => {
      detail.result.current.refetchRoles()
      detail.result.current.refetchGroups()
    })
    expect(refetchRoles).toHaveBeenCalledTimes(1)
    expect(refetchGroups).toHaveBeenCalledTimes(1)
  })

  it("wires all user mutations and invalidates user lists, roles, and groups caches", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchUsersQueryKey(), {})
    qc.setQueryData(listUsersQueryKey(), {})
    qc.setQueryData(getUserRolesQueryKey({ path: { id: "u1" } }), [])
    qc.setQueryData(getUserGroupsQueryKey({ path: { userId: "u1" } }), [])

    const { result } = renderHook(() => useIdentityUserMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.registerUser({ email: "a@b.com" } as never)
      void result.current.toggleUserStatus({ id: "u1", isActive: true } as never)
      void result.current.confirmUserEmail("u1")
      void result.current.deleteUser("u1")
      void result.current.assignUserRoles("u1", [])

      callbacks.toggle.onSuccess?.({}, { body: { activateUser: false } })
      callbacks.confirm.onSuccess?.()
      callbacks.delete.onSuccess?.()
      callbacks.assign.onSuccess?.({}, { path: { id: "u1" } })
      callbacks.register.onError?.(new Error("Email exists"))
    })

    expect(toggleMock).toHaveBeenCalledWith({
      path: { id: "u1" },
      body: { activateUser: false, userId: "u1" },
    })
    expect(confirmMock).toHaveBeenCalledWith({ path: { id: "u1" } })
    expect(deleteMock).toHaveBeenCalledWith({ path: { id: "u1" } })
    expect(assignMock).toHaveBeenCalledWith({
      path: { id: "u1" },
      body: { userId: "u1", userRoles: [] },
    })
    expect(qc.getQueryState(searchUsersQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(listUsersQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(getUserRolesQueryKey({ path: { id: "u1" } }))?.isInvalidated).toBe(true)
    expect(qc.getQueryState(getUserGroupsQueryKey({ path: { userId: "u1" } }))?.isInvalidated).toBe(
      true
    )
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "User deactivated" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Could not create user" })
    )
  })
})

// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getRolePermissionsQueryKey } from "@/api/generated/hooks/identity/useGetRolePermissions"
import { listRolesQueryKey } from "@/api/generated/hooks/identity/useListRoles"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  useListRolesMock,
  useGetRolePermissionsMock,
  useGetPermissionCatalogMock,
  upsertMutateMock,
  deleteMutateMock,
  permsMutateMock,
  callbacks,
} = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  useListRolesMock: vi.fn(),
  useGetRolePermissionsMock: vi.fn(),
  useGetPermissionCatalogMock: vi.fn(),
  upsertMutateMock: vi.fn(),
  deleteMutateMock: vi.fn(),
  permsMutateMock: vi.fn(),
  callbacks: {} as Record<string, Record<string, (...args: unknown[]) => void>>,
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/identity/useListRoles", async (importOriginal) => {
  const actual = await importOriginal<typeof ListRolesMod>()
  return { ...actual, useListRoles: useListRolesMock }
})
vi.mock("@/api/generated/hooks/identity/useGetRolePermissions", async (importOriginal) => {
  const actual = await importOriginal<typeof RolePermsMod>()
  return { ...actual, useGetRolePermissions: useGetRolePermissionsMock }
})
vi.mock("@/api/generated/hooks/identity/useGetPermissionCatalog", () => ({
  useGetPermissionCatalog: useGetPermissionCatalogMock,
}))
vi.mock("@/api/generated/hooks/identity/useCreateOrUpdateRole", () => ({
  useCreateOrUpdateRole: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.upsert = o.mutation
    return { mutateAsync: upsertMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useDeleteRole", () => ({
  useDeleteRole: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.delete = o.mutation
    return { mutateAsync: deleteMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useUpdateRolePermissions", () => ({
  useUpdateRolePermissions: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.perms = o.mutation
    return { mutateAsync: permsMutateMock, isPending: false }
  },
}))

import type * as RolePermsMod from "@/api/generated/hooks/identity/useGetRolePermissions"
import type * as ListRolesMod from "@/api/generated/hooks/identity/useListRoles"
import {
  useAllIdentityRolesQuery,
  useIdentityRoleMutations,
  useIdentityRolesQuery,
  useRolePermissionsDetail,
} from "@/hooks/use-identity-roles"

describe("use-identity-roles", () => {
  const refetchRole = vi.fn()
  const refetchCatalog = vi.fn()

  beforeEach(() => {
    toastAddMock.mockReset()
    refetchRole.mockReset()
    refetchCatalog.mockReset()
    useListRolesMock.mockReset().mockReturnValue({
      data: {
        items: [
          { id: "r1", name: "Admin" },
          { id: "", name: "Blank" },
        ],
        totalCount: 1,
      },
    })
    useGetRolePermissionsMock.mockReset().mockReturnValue({
      data: { id: "r1", name: "Admin" },
      isLoading: false,
      isError: false,
      refetch: refetchRole,
    })
    useGetPermissionCatalogMock.mockReset().mockReturnValue({
      data: [{ name: "users.read" }],
      isLoading: false,
      isError: false,
      refetch: refetchCatalog,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries paged roles, all roles, and disables permission details when roleId is null", () => {
    const paged = renderHook(() =>
      useIdentityRolesQuery({ pageNumber: 2, pageSize: 25, search: "  adm  " })
    )
    expect(useListRolesMock).toHaveBeenCalledWith({
      query: { PageNumber: 2, PageSize: 25, Search: "adm" },
    })
    expect(paged.result.current.paged.items).toBeDefined()

    const all = renderHook(() => useAllIdentityRolesQuery())
    expect(useListRolesMock).toHaveBeenLastCalledWith({
      query: { PageNumber: 1, PageSize: 100 },
    })
    expect(all.result.current.roles).toHaveLength(1)

    const detail = renderHook(() => useRolePermissionsDetail(null))
    expect(useGetRolePermissionsMock).toHaveBeenCalledWith(
      { path: { id: "" } },
      { query: { enabled: false } }
    )
    act(() => {
      detail.result.current.refetch()
    })
    expect(refetchRole).toHaveBeenCalledTimes(1)
    expect(refetchCatalog).toHaveBeenCalledTimes(1)
  })

  it("invalidates roles and role permissions on upsert, delete, and permission mutations", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(listRolesQueryKey(), {})
    qc.setQueryData(getRolePermissionsQueryKey({ path: { id: "r1" } }), {})

    const { result } = renderHook(() => useIdentityRoleMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.saveRole({ name: "Editor" } as never)
      void result.current.deleteRole("r1")
      void result.current.updateRolePermissions("r1", ["a.read"])
      callbacks.upsert.onSuccess?.({}, { body: { id: "r1" } })
      callbacks.upsert.onSuccess?.({}, { body: {} })
      callbacks.delete.onSuccess?.()
      callbacks.perms.onSuccess?.({}, { path: { id: "r1" } })
      callbacks.perms.onError?.(new Error("Denied"))
    })

    expect(upsertMutateMock).toHaveBeenCalledWith({ body: { name: "Editor" } })
    expect(deleteMutateMock).toHaveBeenCalledWith({ path: { id: "r1" } })
    expect(permsMutateMock).toHaveBeenCalledWith({
      path: { id: "r1" },
      body: { roleId: "r1", permissions: ["a.read"] },
    })
    expect(qc.getQueryState(listRolesQueryKey())?.isInvalidated).toBe(true)
    expect(
      qc.getQueryState(getRolePermissionsQueryKey({ path: { id: "r1" } }))?.isInvalidated
    ).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Role updated" })
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Role created" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Permission update failed" })
    )
  })
})

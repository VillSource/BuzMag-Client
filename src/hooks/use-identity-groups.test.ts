// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getGroupByIdQueryKey } from "@/api/generated/hooks/identity/useGetGroupById"
import { getGroupMembersQueryKey } from "@/api/generated/hooks/identity/useGetGroupMembers"
import { listGroupsQueryKey } from "@/api/generated/hooks/identity/useListGroups"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  useListGroupsMock,
  useGetGroupByIdMock,
  useGetGroupMembersMock,
  createMutateMock,
  updateMutateMock,
  deleteMutateMock,
  addMembersMutateMock,
  removeMemberMutateMock,
  callbacks,
} = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  useListGroupsMock: vi.fn(),
  useGetGroupByIdMock: vi.fn(),
  useGetGroupMembersMock: vi.fn(),
  createMutateMock: vi.fn(),
  updateMutateMock: vi.fn(),
  deleteMutateMock: vi.fn(),
  addMembersMutateMock: vi.fn(),
  removeMemberMutateMock: vi.fn(),
  callbacks: {} as Record<string, Record<string, (...args: unknown[]) => void>>,
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/identity/useListGroups", async (importOriginal) => {
  const actual = await importOriginal<typeof ListGroupsMod>()
  return { ...actual, useListGroups: useListGroupsMock }
})
vi.mock("@/api/generated/hooks/identity/useGetGroupById", async (importOriginal) => {
  const actual = await importOriginal<typeof GetGroupMod>()
  return { ...actual, useGetGroupById: useGetGroupByIdMock }
})
vi.mock("@/api/generated/hooks/identity/useGetGroupMembers", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMembersMod>()
  return { ...actual, useGetGroupMembers: useGetGroupMembersMock }
})
vi.mock("@/api/generated/hooks/identity/useCreateGroup", () => ({
  useCreateGroup: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.create = o.mutation
    return { mutateAsync: createMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useUpdateGroup", () => ({
  useUpdateGroup: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.update = o.mutation
    return { mutateAsync: updateMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useDeleteGroup", () => ({
  useDeleteGroup: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.delete = o.mutation
    return { mutateAsync: deleteMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useAddUsersToGroup", () => ({
  useAddUsersToGroup: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.add = o.mutation
    return { mutateAsync: addMembersMutateMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/identity/useRemoveUserFromGroup", () => ({
  useRemoveUserFromGroup: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.remove = o.mutation
    return { mutateAsync: removeMemberMutateMock, isPending: false }
  },
}))

import type * as GetGroupMod from "@/api/generated/hooks/identity/useGetGroupById"
import type * as GetMembersMod from "@/api/generated/hooks/identity/useGetGroupMembers"
import type * as ListGroupsMod from "@/api/generated/hooks/identity/useListGroups"
import {
  useIdentityGroupDetail,
  useIdentityGroupMutations,
  useIdentityGroupsQuery,
} from "@/hooks/use-identity-groups"

describe("use-identity-groups", () => {
  const refetchMembers = vi.fn()

  beforeEach(() => {
    toastAddMock.mockReset()
    refetchMembers.mockReset()
    useListGroupsMock.mockReset().mockReturnValue({
      data: [
        { id: "g1", name: "Admins" },
        { id: "", name: "Invalid" },
      ],
    })
    useGetGroupByIdMock
      .mockReset()
      .mockReturnValue({ data: { id: "g1", name: "Admins" }, isLoading: false })
    useGetGroupMembersMock.mockReset().mockReturnValue({
      data: [{ userId: "u1" }, { userId: "" }],
      isLoading: false,
      isError: false,
      refetch: refetchMembers,
    })
  })

  afterEach(() => {
    cleanup()
  })

  it("trims search query, filters blank IDs, and disables detail queries when groupId is null", () => {
    const list = renderHook(() => useIdentityGroupsQuery("  admin  "))
    expect(useListGroupsMock).toHaveBeenCalledWith({ query: { search: "admin" } })
    expect(list.result.current.groups).toHaveLength(1)

    renderHook(() => useIdentityGroupsQuery("   "))
    expect(useListGroupsMock).toHaveBeenLastCalledWith({ query: { search: undefined } })

    const disabled = renderHook(() => useIdentityGroupDetail(null))
    expect(useGetGroupByIdMock).toHaveBeenCalledWith(
      { path: { id: "" } },
      { query: { enabled: false } }
    )
    expect(disabled.result.current.members).toHaveLength(1)

    act(() => {
      disabled.result.current.refetchMembers()
    })
    expect(refetchMembers).toHaveBeenCalledTimes(1)
  })

  it("wires group mutations, invalidates list and detail caches, and formats add-member toast", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(listGroupsQueryKey(), [])
    qc.setQueryData(getGroupByIdQueryKey({ path: { id: "g1" } }), {})
    qc.setQueryData(getGroupMembersQueryKey({ path: { groupId: "g1" } }), [])

    const { result } = renderHook(() => useIdentityGroupMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.createGroup({ name: "Ops" } as never)
      void result.current.updateGroup("g1", { name: "Ops 2" } as never)
      void result.current.deleteGroup("g1")
      void result.current.addUsersToGroup("g1", ["u1", "u2"])
      void result.current.removeUserFromGroup("g1", "u1")

      callbacks.create.onSuccess?.()
      callbacks.update.onSuccess?.({}, { path: { id: "g1" } })
      callbacks.delete.onSuccess?.()
      callbacks.add.onSuccess?.(
        { addedCount: 1, alreadyMemberUserIds: ["u2"] },
        { path: { groupId: "g1" } }
      )
      callbacks.remove.onSuccess?.({}, { path: { groupId: "g1" } })
      callbacks.create.onError?.(new Error("Duplicate"))
    })

    expect(createMutateMock).toHaveBeenCalledWith({ body: { name: "Ops" } })
    expect(updateMutateMock).toHaveBeenCalledWith({ path: { id: "g1" }, body: { name: "Ops 2" } })
    expect(deleteMutateMock).toHaveBeenCalledWith({ path: { id: "g1" } })
    expect(addMembersMutateMock).toHaveBeenCalledWith({
      path: { groupId: "g1" },
      body: { userIds: ["u1", "u2"] },
    })
    expect(removeMemberMutateMock).toHaveBeenCalledWith({ path: { groupId: "g1", userId: "u1" } })
    expect(qc.getQueryState(listGroupsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(getGroupByIdQueryKey({ path: { id: "g1" } }))?.isInvalidated).toBe(true)
    expect(
      qc.getQueryState(getGroupMembersQueryKey({ path: { groupId: "g1" } }))?.isInvalidated
    ).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Added 1 member",
      description: "1 already in group",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Could not create group" })
    )
  })
})

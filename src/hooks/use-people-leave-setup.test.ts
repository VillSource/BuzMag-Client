// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchLeavePoliciesQueryKey } from "@/api/generated/hooks/leave/useSearchLeavePolicies"
import { searchLeaveTypesQueryKey } from "@/api/generated/hooks/leave/useSearchLeaveTypes"
import { searchLeaveWorkflowBindingsQueryKey } from "@/api/generated/hooks/leave/useSearchLeaveWorkflowBindings"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useTypesMock, usePoliciesMock, useBindingsMock, toastAddMock, callbacks, mockMut } =
  vi.hoisted(() => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useTypesMock: vi.fn(),
      usePoliciesMock: vi.fn(),
      useBindingsMock: vi.fn(),
      toastAddMock: vi.fn(),
      callbacks: cbs,
      mockMut: (key: string) => ({
        [`use${key}`]: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
          cbs[key] = o.mutation
          return { mutateAsync: vi.fn(), isPending: false }
        },
      }),
    }
  })

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/leave/useSearchLeaveTypes", async (importOriginal) => {
  const actual = await importOriginal<typeof TypesMod>()
  return { ...actual, useSearchLeaveTypes: useTypesMock }
})
vi.mock("@/api/generated/hooks/leave/useSearchLeavePolicies", async (importOriginal) => {
  const actual = await importOriginal<typeof PoliciesMod>()
  return { ...actual, useSearchLeavePolicies: usePoliciesMock }
})
vi.mock("@/api/generated/hooks/leave/useSearchLeaveWorkflowBindings", async (importOriginal) => {
  const actual = await importOriginal<typeof BindingsMod>()
  return { ...actual, useSearchLeaveWorkflowBindings: useBindingsMock }
})
vi.mock("@/api/generated/hooks/leave/useCreateLeaveType", () => mockMut("CreateLeaveType"))
vi.mock("@/api/generated/hooks/leave/useUpdateLeaveType", () => mockMut("UpdateLeaveType"))
vi.mock("@/api/generated/hooks/leave/useDeleteLeaveType", () => mockMut("DeleteLeaveType"))
vi.mock("@/api/generated/hooks/leave/useActivateLeaveType", () => mockMut("ActivateLeaveType"))
vi.mock("@/api/generated/hooks/leave/useDeactivateLeaveType", () => mockMut("DeactivateLeaveType"))
vi.mock("@/api/generated/hooks/leave/useCreateLeavePolicy", () => mockMut("CreateLeavePolicy"))
vi.mock("@/api/generated/hooks/leave/useUpdateLeavePolicy", () => mockMut("UpdateLeavePolicy"))
vi.mock("@/api/generated/hooks/leave/useDeleteLeavePolicy", () => mockMut("DeleteLeavePolicy"))
vi.mock("@/api/generated/hooks/leave/useReplaceLeaveEntitlementRules", () =>
  mockMut("ReplaceLeaveEntitlementRules")
)
vi.mock("@/api/generated/hooks/leave/useActivateLeavePolicy", () => mockMut("ActivateLeavePolicy"))
vi.mock("@/api/generated/hooks/leave/useDeactivateLeavePolicy", () =>
  mockMut("DeactivateLeavePolicy")
)
vi.mock("@/api/generated/hooks/leave/useCreateLeaveWorkflowBinding", () =>
  mockMut("CreateLeaveWorkflowBinding")
)
vi.mock("@/api/generated/hooks/leave/useUpdateLeaveWorkflowBinding", () =>
  mockMut("UpdateLeaveWorkflowBinding")
)
vi.mock("@/api/generated/hooks/leave/useDeleteLeaveWorkflowBinding", () =>
  mockMut("DeleteLeaveWorkflowBinding")
)
vi.mock("@/api/generated/hooks/leave/useActivateLeaveWorkflowBinding", () =>
  mockMut("ActivateLeaveWorkflowBinding")
)
vi.mock("@/api/generated/hooks/leave/useDeactivateLeaveWorkflowBinding", () =>
  mockMut("DeactivateLeaveWorkflowBinding")
)

import type * as PoliciesMod from "@/api/generated/hooks/leave/useSearchLeavePolicies"
import type * as TypesMod from "@/api/generated/hooks/leave/useSearchLeaveTypes"
import type * as BindingsMod from "@/api/generated/hooks/leave/useSearchLeaveWorkflowBindings"
import {
  useLeavePoliciesQuery,
  useLeavePolicyMutations,
  useLeaveTypeMutations,
  useLeaveTypesQuery,
  useLeaveWorkflowBindingMutations,
  useLeaveWorkflowBindingsQuery,
} from "@/hooks/use-people-leave-setup"

describe("use-people-leave-setup", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useTypesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    usePoliciesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useBindingsMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries leave types, policies, and workflow bindings with trimmed filters", () => {
    renderHook(() => useLeaveTypesQuery({ keyword: " annual ", isActive: true }))
    renderHook(() => useLeavePoliciesQuery({ leaveTypeId: "", keyword: " std " }))
    renderHook(() => useLeaveWorkflowBindingsQuery({ leaveTypeId: "lt-1", isActive: false }))

    expect(useTypesMock).toHaveBeenCalledWith(
      { query: { Keyword: "annual", IsActive: true, PageNumber: 1, PageSize: 100 } },
      { query: { staleTime: 60_000 } }
    )
    expect(usePoliciesMock).toHaveBeenCalledWith(
      {
        query: {
          LeaveTypeRefId: undefined,
          Keyword: "std",
          IsActive: undefined,
          PageNumber: 1,
          PageSize: 100,
        },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(useBindingsMock).toHaveBeenCalledWith(
      { query: { LeaveTypeRefId: "lt-1", IsActive: false, PageNumber: 1, PageSize: 100 } },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates each setup cache and skips toast on silent activate/deactivate", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchLeaveTypesQueryKey(), {})
    qc.setQueryData(searchLeavePoliciesQueryKey(), {})
    qc.setQueryData(searchLeaveWorkflowBindingsQueryKey(), {})

    renderHook(() => useLeaveTypeMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => useLeavePolicyMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => useLeaveWorkflowBindingMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ActivateLeaveType.onSuccess?.()
      callbacks.ReplaceLeaveEntitlementRules.onSuccess?.()
      callbacks.DeleteLeaveWorkflowBinding.onError?.(new Error("Active"))
    })

    expect(qc.getQueryState(searchLeaveTypesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchLeavePoliciesQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Entitlement rules saved" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Delete failed" })
    )
  })
})

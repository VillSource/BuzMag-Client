// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchShiftDefinitionsQueryKey } from "@/api/generated/hooks/timeAttendance/useSearchShiftDefinitions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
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
vi.mock(
  "@/api/generated/hooks/timeAttendance/useSearchShiftDefinitions",
  async (importOriginal) => {
    const actual = await importOriginal<typeof SearchMod>()
    return { ...actual, useSearchShiftDefinitions: useSearchMock }
  }
)
vi.mock("@/api/generated/hooks/timeAttendance/useCreateShiftDefinition", () =>
  mockMut("CreateShiftDefinition")
)
vi.mock("@/api/generated/hooks/timeAttendance/useUpdateShiftDefinition", () =>
  mockMut("UpdateShiftDefinition")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeleteShiftDefinition", () =>
  mockMut("DeleteShiftDefinition")
)
vi.mock("@/api/generated/hooks/timeAttendance/useActivateShiftDefinition", () =>
  mockMut("ActivateShiftDefinition")
)
vi.mock("@/api/generated/hooks/timeAttendance/useDeactivateShiftDefinition", () =>
  mockMut("DeactivateShiftDefinition")
)

import type * as SearchMod from "@/api/generated/hooks/timeAttendance/useSearchShiftDefinitions"
import { useShiftDefinitionMutations, useShiftDefinitionsQuery } from "@/hooks/use-people-shifts"

describe("use-people-shifts", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries shift definitions with default pagination and trimmed keyword", () => {
    renderHook(() => useShiftDefinitionsQuery({ keyword: " night ", isActive: true }))
    expect(useSearchMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 50, Keyword: "night", IsActive: true } },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates shift definitions cache on mutation success and toasts errors", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchShiftDefinitionsQueryKey(), {})
    renderHook(() => useShiftDefinitionMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateShiftDefinition.onSuccess?.()
      callbacks.DeleteShiftDefinition.onError?.(new Error("In use"))
    })

    expect(qc.getQueryState(searchShiftDefinitionsQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Shift definition created",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Delete shift failed" })
    )
  })
})

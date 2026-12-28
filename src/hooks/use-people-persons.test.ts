// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getPersonByRefIdQueryKey } from "@/api/generated/hooks/people/useGetPersonByRefId"
import { getPersonNameHistoryQueryKey } from "@/api/generated/hooks/people/useGetPersonNameHistory"
import { searchPersonsQueryKey } from "@/api/generated/hooks/people/useSearchPersons"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useGetMock, useHistMock, toastAddMock, callbacks, mockMut } = vi.hoisted(
  () => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useSearchMock: vi.fn(),
      useGetMock: vi.fn(),
      useHistMock: vi.fn(),
      toastAddMock: vi.fn(),
      callbacks: cbs,
      mockMut: (key: string) => ({
        [`use${key}`]: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
          cbs[key] = o.mutation
          return { mutateAsync: vi.fn(), isPending: false }
        },
      }),
    }
  }
)

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/people/useSearchPersons", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchPersons: useSearchMock }
})
vi.mock("@/api/generated/hooks/people/useGetPersonByRefId", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetPersonByRefId: useGetMock }
})
vi.mock("@/api/generated/hooks/people/useGetPersonNameHistory", async (importOriginal) => {
  const actual = await importOriginal<typeof HistMod>()
  return { ...actual, useGetPersonNameHistory: useHistMock }
})
vi.mock("@/api/generated/hooks/people/useCreatePerson", () => mockMut("CreatePerson"))
vi.mock("@/api/generated/hooks/people/useUpdatePersonContactProfile", () =>
  mockMut("UpdatePersonContactProfile")
)
vi.mock("@/api/generated/hooks/people/useChangePersonLegalName", () =>
  mockMut("ChangePersonLegalName")
)
vi.mock("@/api/generated/hooks/people/useActivatePerson", () => mockMut("ActivatePerson"))
vi.mock("@/api/generated/hooks/people/useDeactivatePerson", () => mockMut("DeactivatePerson"))
vi.mock("@/api/generated/hooks/people/useDeletePerson", () => mockMut("DeletePerson"))
vi.mock("@/api/generated/hooks/people/useBindPersonUser", () => mockMut("BindPersonUser"))
vi.mock("@/api/generated/hooks/people/useUnbindPersonUser", () => mockMut("UnbindPersonUser"))

import type * as GetMod from "@/api/generated/hooks/people/useGetPersonByRefId"
import type * as HistMod from "@/api/generated/hooks/people/useGetPersonNameHistory"
import type * as SearchMod from "@/api/generated/hooks/people/useSearchPersons"
import {
  usePeoplePersonDetailQuery,
  usePeoplePersonMutations,
  usePeoplePersonNameHistoryQuery,
  usePeoplePersonsQuery,
} from "@/hooks/use-people-persons"

describe("use-people-persons", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
    useHistMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps person filters and disables detail/history when personRefId is null", () => {
    renderHook(() =>
      usePeoplePersonsQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: "ada",
        legalEntityRefId: "all",
        boundFilter: "bound",
        statusFilter: "inactive",
      })
    )
    renderHook(() => usePeoplePersonDetailQuery(null))
    renderHook(() => usePeoplePersonNameHistoryQuery("p1", false))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 20,
        Keyword: "ada",
        LegalEntityRefId: undefined,
        HasBoundUser: true,
        IsActive: false,
      },
    })
    expect(useGetMock).toHaveBeenCalledWith(
      { path: { personRefId: "" } },
      { query: { enabled: false } }
    )
    expect(useHistMock).toHaveBeenCalledWith(
      { path: { personRefId: "p1" } },
      { query: { enabled: false } }
    )
  })

  it("invalidates person list, detail, and name history on mutations", () => {
    const qc = createTestQueryClient()
    const detail = getPersonByRefIdQueryKey({ path: { personRefId: "p1" } })
    const hist = getPersonNameHistoryQueryKey({ path: { personRefId: "p1" } })
    qc.setQueryData(searchPersonsQueryKey(), {})
    qc.setQueryData(detail, {})
    qc.setQueryData(hist, [])

    renderHook(() => usePeoplePersonMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ChangePersonLegalName.onSuccess?.({}, { path: { personRefId: "p1" } })
      callbacks.BindPersonUser.onError?.(new Error("Already bound"))
    })

    expect(qc.getQueryState(searchPersonsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(hist)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Bind user failed" })
    )
  })
})

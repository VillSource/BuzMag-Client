// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getPersonByRefIdQueryKey } from "@/api/generated/hooks/people/useGetPersonByRefId"
import { getPersonWithSensitiveProfileQueryKey } from "@/api/generated/hooks/people/useGetPersonWithSensitiveProfile"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSensitiveMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSensitiveMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/people/useGetPersonWithSensitiveProfile", async (importOriginal) => {
  const actual = await importOriginal<typeof SensitiveMod>()
  return { ...actual, useGetPersonWithSensitiveProfile: useSensitiveMock }
})
vi.mock("@/api/generated/hooks/people/useUpdatePersonSensitiveProfile", () =>
  mockMut("UpdatePersonSensitiveProfile")
)
vi.mock("@/api/generated/hooks/people/useUpsertPersonIdentification", () =>
  mockMut("UpsertPersonIdentification")
)
vi.mock("@/api/generated/hooks/people/useRemovePersonIdentification", () =>
  mockMut("RemovePersonIdentification")
)
vi.mock("@/api/generated/hooks/people/useUpsertPersonEmergencyContact", () =>
  mockMut("UpsertPersonEmergencyContact")
)
vi.mock("@/api/generated/hooks/people/useRemovePersonEmergencyContact", () =>
  mockMut("RemovePersonEmergencyContact")
)

import type * as SensitiveMod from "@/api/generated/hooks/people/useGetPersonWithSensitiveProfile"
import {
  usePeoplePersonSensitiveMutations,
  usePeoplePersonSensitiveQuery,
} from "@/hooks/use-people-sensitive"

describe("use-people-sensitive", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSensitiveMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("enables sensitive query only when personRefId is present and revealed is true", () => {
    renderHook(() => usePeoplePersonSensitiveQuery("p1", false))
    expect(useSensitiveMock).toHaveBeenCalledWith(
      { path: { personRefId: "p1" } },
      { query: { enabled: false } }
    )

    renderHook(() => usePeoplePersonSensitiveQuery("p1", true))
    expect(useSensitiveMock).toHaveBeenLastCalledWith(
      { path: { personRefId: "p1" } },
      { query: { enabled: true } }
    )
  })

  it("invalidates sensitive and base person caches on mutations", () => {
    const qc = createTestQueryClient()
    const sensKey = getPersonWithSensitiveProfileQueryKey({ path: { personRefId: "p1" } })
    const personKey = getPersonByRefIdQueryKey({ path: { personRefId: "p1" } })
    qc.setQueryData(sensKey, {})
    qc.setQueryData(personKey, {})

    renderHook(() => usePeoplePersonSensitiveMutations("p1"), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.UpsertPersonIdentification.onSuccess?.()
      callbacks.RemovePersonEmergencyContact.onError?.(new Error("Denied"))
    })

    expect(qc.getQueryState(sensKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(personKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Identification saved" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Remove failed" })
    )
  })
})

// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { elsaLabelsEndpointsLabelsListListQueryKey } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsListList"
import { elsaLabelsEndpointsWorkflowDefinitionLabelsListListQueryKey } from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsListList"
import { asElsaRequest } from "@/lib/workflows/elsa-request-helpers"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useLabelsMock, useDefLabelsMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useLabelsMock: vi.fn(),
    useDefLabelsMock: vi.fn(),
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
  "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsListList",
  async (importOriginal) => {
    const actual = await importOriginal<typeof ListMod>()
    return { ...actual, useElsaLabelsEndpointsLabelsListList: useLabelsMock }
  }
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsListList",
  async (importOriginal) => {
    const actual = await importOriginal<typeof DefLabelsMod>()
    return { ...actual, useElsaLabelsEndpointsWorkflowDefinitionLabelsListList: useDefLabelsMock }
  }
)
vi.mock("@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsPostCreate", () =>
  mockMut("ElsaLabelsEndpointsLabelsPostCreate")
)
vi.mock("@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsUpdateUpdate", () =>
  mockMut("ElsaLabelsEndpointsLabelsUpdateUpdate")
)
vi.mock("@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsDeleteDelete", () =>
  mockMut("ElsaLabelsEndpointsLabelsDeleteDelete")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate",
  () => mockMut("ElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate")
)

import type * as ListMod from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsLabelsListList"
import type * as DefLabelsMod from "@/api/generated/hooks/elsa/useElsaLabelsEndpointsWorkflowDefinitionLabelsListList"
import {
  useDefinitionLabelsQuery,
  useWorkflowLabelMutations,
  useWorkflowLabelsQuery,
} from "@/hooks/use-workflow-labels"

describe("use-workflow-labels", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useLabelsMock.mockReset().mockReturnValue({
      data: { items: [{ id: "l1", name: "HR", color: "#00f" }] },
    })
    useDefLabelsMock.mockReset().mockReturnValue({ data: { items: ["l1"] } })
  })

  afterEach(() => {
    cleanup()
  })

  it("builds labelMap and disables definition labels query when id is null", () => {
    const labels = renderHook(() => useWorkflowLabelsQuery())
    expect(labels.result.current.labelMap.get("l1")?.name).toBe("HR")

    renderHook(() => useDefinitionLabelsQuery(null))
    expect(useDefLabelsMock).toHaveBeenCalledWith(
      { body: { id: "" } },
      { query: { enabled: false } }
    )
  })

  it("invalidates labels and definition label lists on mutations", () => {
    const qc = createTestQueryClient()
    const listKey = elsaLabelsEndpointsLabelsListListQueryKey({
      body: asElsaRequest({ page: 0, pageSize: 100 }),
    })
    const defKey = elsaLabelsEndpointsWorkflowDefinitionLabelsListListQueryKey({
      body: asElsaRequest({ id: "def-1" }),
    })
    qc.setQueryData(listKey, {})
    qc.setQueryData(defKey, {})

    renderHook(() => useWorkflowLabelMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ElsaLabelsEndpointsLabelsPostCreate.onSuccess?.()
      callbacks.ElsaLabelsEndpointsWorkflowDefinitionLabelsUpdateUpdate.onSuccess?.(
        {},
        { body: { id: "def-1", ids: ["l1"] } }
      )
      callbacks.ElsaLabelsEndpointsLabelsDeleteDelete.onError?.(new Error("Denied"))
    })

    expect(qc.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(defKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Workflow labels updated" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Could not delete label" })
    )
  })
})

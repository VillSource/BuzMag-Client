// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useListMock, exportMock, downloadMock, toastAddMock, callbacks, mockMut } = vi.hoisted(
  () => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useListMock: vi.fn(),
      exportMock: vi.fn(),
      downloadMock: vi.fn(),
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
vi.mock("@/lib/workflows/elsa-request-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof ReqHelpers>()
  return { ...actual, triggerJsonDownload: downloadMock }
})
vi.mock(
  "@/api/generated/clients/elsa/getElsaWorkflowsApiEndpointsWorkflowInstancesExportExport1",
  () => ({
    getElsaWorkflowsApiEndpointsWorkflowInstancesExportExport1: (args: unknown) => ({
      unwrap: () => exportMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/hooks/elsa/useGetElsaWorkflowsApiEndpointsWorkflowInstancesListList",
  () => ({
    useGetElsaWorkflowsApiEndpointsWorkflowInstancesListList: useListMock,
  })
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesDeleteDelete",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowInstancesDeleteDelete")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesBulkCancelBulkCancel",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowInstancesBulkCancelBulkCancel")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1")
)

import type * as ReqHelpers from "@/lib/workflows/elsa-request-helpers"
import {
  useWorkflowInstanceMutations,
  useWorkflowInstancesList,
} from "@/hooks/use-workflow-instance-mutations"

describe("use-workflow-instance-mutations", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    exportMock.mockReset()
    downloadMock.mockReset()
    useListMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps instance list filters to zero-based paging", () => {
    renderHook(() =>
      useWorkflowInstancesList({
        page: 2,
        pageSize: 25,
        searchTerm: " run ",
        status: "Running",
        subStatus: "all",
        definitionId: "def-1",
      })
    )
    expect(useListMock).toHaveBeenCalledWith({
      body: {
        page: 1,
        pageSize: 25,
        searchTerm: "run",
        status: "Running",
        subStatus: undefined,
        definitionId: "def-1",
        orderBy: "Created",
        orderDirection: "Descending",
      },
    })
  })

  it("invalidates instance caches on mutations and exports instance JSON", async () => {
    const qc = createTestQueryClient()
    const listKey = [{ url: "/api/v1/elsa/workflow-instances" }]
    const detailKey = ["elsa-workflow-instance", "i-1"]
    qc.setQueryData(listKey, {})
    qc.setQueryData(detailKey, {})
    exportMock.mockResolvedValue({ id: "i-1" })

    const { result } = renderHook(() => useWorkflowInstanceMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      callbacks.ElsaWorkflowsApiEndpointsWorkflowInstancesCancelCancel.onSuccess?.()
      callbacks.ElsaWorkflowsApiEndpointsWorkflowInstancesBulkDeleteBulkDelete1.onError?.(
        new Error("Denied")
      )
    })
    await act(async () => {
      await result.current.exportInstance("i-1")
    })

    expect(qc.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(downloadMock).toHaveBeenCalledWith("instance-i-1.json", { id: "i-1" })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Workflow instance cancelled",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Bulk delete failed" })
    )
  })
})

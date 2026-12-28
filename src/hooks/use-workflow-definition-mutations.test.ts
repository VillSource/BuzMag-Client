// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  toastAddMock,
  exportClientMock,
  revertClientMock,
  importClientMock,
  executeClientMock,
  dispatchClientMock,
  downloadHelperMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    toastAddMock: vi.fn(),
    exportClientMock: vi.fn(),
    revertClientMock: vi.fn(),
    importClientMock: vi.fn(),
    executeClientMock: vi.fn(),
    dispatchClientMock: vi.fn(),
    downloadHelperMock: vi.fn(),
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
vi.mock("@/lib/workflows/elsa-request-helpers", async (importOriginal) => {
  const actual = await importOriginal<typeof ReqHelpers>()
  return { ...actual, triggerJsonDownload: downloadHelperMock }
})
vi.mock(
  "@/api/generated/clients/elsa/getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1",
  () => ({
    getElsaWorkflowsApiEndpointsWorkflowDefinitionsExportExport1: (args: unknown) => ({
      unwrap: () => exportClientMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsVersionRevertVersion: (args: unknown) => ({
      unwrap: () => revertClientMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1",
  () => ({
    postElsaWorkflowsApiEndpointsWorkflowDefinitionsImportImport1: (args: unknown) => ({
      unwrap: () => importClientMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsExecutePostEndpoint: (args: unknown) => ({
      unwrap: () => executeClientMock(args),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsDispatchEndpoint: (args: unknown) => ({
      unwrap: () => dispatchClientMock(args),
    }),
  })
)
vi.mock("@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost", () =>
  mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsPublishPublish")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsRetractRetract")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsDeleteDelete")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkPublishBulkPublish")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkRetractBulkRetract")
)
vi.mock(
  "@/api/generated/hooks/elsa/useElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete",
  () => mockMut("ElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete")
)

import type * as ReqHelpers from "@/lib/workflows/elsa-request-helpers"
import { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definition-mutations"

describe("useWorkflowDefinitionMutations", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    exportClientMock.mockReset()
    revertClientMock.mockReset()
    importClientMock.mockReset()
    executeClientMock.mockReset()
    dispatchClientMock.mockReset()
    downloadHelperMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("invalidates definition/version caches on lifecycle mutations and only toasts save when publishing", () => {
    const qc = createTestQueryClient()
    const listKey = [{ url: "/api/v1/elsa/workflow-definitions" }]
    const detailKey = ["elsa-workflow-definition-detail"]
    const versionsKey = ["elsa-workflow-definition-versions", "def-1"]
    qc.setQueryData(listKey, {})
    qc.setQueryData(detailKey, {})
    qc.setQueryData(versionsKey, [])

    renderHook(() => useWorkflowDefinitionMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.ElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost.onSuccess?.(
        { definitionId: "def-1" },
        { body: { publish: false } }
      )
    })
    expect(qc.getQueryState(listKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(false)
    expect(qc.getQueryState(versionsKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).not.toHaveBeenCalled()

    act(() => {
      callbacks.ElsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost.onSuccess?.(
        { definitionId: "def-1" },
        { body: { publish: true } }
      )
      callbacks.ElsaWorkflowsApiEndpointsWorkflowDefinitionsBulkDeleteBulkDelete.onError?.(
        new Error("Denied")
      )
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Workflow saved & published",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Bulk delete failed" })
    )
  })

  it("exports JSON with sanitized filename and executes/dispatches workflows cleanly", async () => {
    exportClientMock.mockResolvedValue({ definitionId: "def-1" })
    executeClientMock.mockResolvedValue({ workflowState: { id: "inst-1" } })
    dispatchClientMock.mockResolvedValue({ instanceId: "inst-2" })
    revertClientMock.mockResolvedValue({})
    importClientMock.mockResolvedValue({})

    const qc = createTestQueryClient()
    const instKey = [{ url: "/api/v1/elsa/workflow-instances" }]
    qc.setQueryData(instKey, {})

    const { result } = renderHook(() => useWorkflowDefinitionMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    await act(async () => {
      await result.current.exportDefinition("def-1", "Leave Approval / v2")
      await result.current.runWorkflow({
        definitionId: "def-1",
        mode: "execute",
        inputJson: '{"days":3}',
        correlationId: " corr-1 ",
      })
      await result.current.runWorkflow({
        definitionId: "def-1",
        mode: "dispatch",
      })
      await result.current.revertToVersion({ definitionId: "def-1", version: 2 })
      await result.current.importWorkflowJson({ definitionId: "def-2" } as never)
    })

    expect(downloadHelperMock).toHaveBeenCalledWith("leave-approval---v2.workflow.json", {
      definitionId: "def-1",
    })
    expect(executeClientMock).toHaveBeenCalledWith({
      path: { definitionId: "def-1" },
      body: { correlationId: "corr-1", versionOptions: "Latest", input: { days: 3 } },
    })
    expect(dispatchClientMock).toHaveBeenCalledTimes(1)
    expect(qc.getQueryState(instKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Reverted to v2" })
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Workflow JSON imported" })
  })
})

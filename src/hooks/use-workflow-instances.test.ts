// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"

const {
  getInstanceMock,
  getDefByIdMock,
  getDefByDefIdMock,
  listSummariesMock,
  listJournalMock,
  listVarsMock,
  listExecsMock,
} = vi.hoisted(() => ({
  getInstanceMock: vi.fn(),
  getDefByIdMock: vi.fn(),
  getDefByDefIdMock: vi.fn(),
  listSummariesMock: vi.fn(),
  listJournalMock: vi.fn(),
  listVarsMock: vi.fn(),
  listExecsMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/shell/shell-chrome-context", () => ({ useImmersiveMobileShell: vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-workflow-studio", () => ({ useAutoCollapseSecondaryNav: vi.fn() }))
vi.mock("@/hooks/use-workflow-catalog", () => ({
  useWorkflowCatalog: () => ({ descriptorMap: new Map(), isLoadingCatalog: false }),
}))
vi.mock("@/hooks/use-workflow-elk-layout", () => ({
  useElkLaidOutGraph: (g: unknown) => g,
}))
vi.mock("@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesGetGet", () => ({
  elsaWorkflowsApiEndpointsWorkflowInstancesGetGet: (a: unknown) => ({
    unwrap: () => getInstanceMock(a),
  }),
}))
vi.mock("@/api/generated/clients/elsa/getWorkflowDefinitionById", () => ({
  getWorkflowDefinitionById: (a: unknown) => ({ unwrap: () => getDefByIdMock(a) }),
}))
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1: (
      a: unknown
    ) => ({ unwrap: () => getDefByDefIdMock(a) }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityExecutionSummariesListSummariesEndpoint",
  () => ({
    elsaWorkflowsApiEndpointsActivityExecutionSummariesListSummariesEndpoint: (a: unknown) => ({
      unwrap: () => listSummariesMock(a),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesJournalListGet",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowInstancesJournalListGet: (a: unknown) => ({
      unwrap: () => listJournalMock(a),
    }),
  })
)
vi.mock(
  "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowInstancesVariablesListList",
  () => ({
    elsaWorkflowsApiEndpointsWorkflowInstancesVariablesListList: (a: unknown) => ({
      unwrap: () => listVarsMock(a),
    }),
  })
)
vi.mock("@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityExecutionsListList", () => ({
  elsaWorkflowsApiEndpointsActivityExecutionsListList: (a: unknown) => ({
    unwrap: () => listExecsMock(a),
  }),
}))

import {
  useWorkflowActivityExecutions,
  useWorkflowInstanceExecutionViewer,
} from "@/hooks/use-workflow-instances"

describe("use-workflow-instances", () => {
  beforeEach(() => {
    getInstanceMock.mockReset().mockResolvedValue({
      id: "inst-1",
      definitionId: "def-1",
      definitionVersionId: "ver-1",
      version: 2,
      status: "Finished",
      workflowState: { bookmarks: [] },
    })
    getDefByIdMock.mockReset().mockRejectedValue(new Error("404"))
    getDefByDefIdMock.mockReset().mockResolvedValue({
      definitionId: "def-1",
      version: 2,
      root: { type: "Elsa.Flowchart", activities: [], connections: [] },
    })
    listSummariesMock.mockReset().mockResolvedValue({ items: [] })
    listJournalMock.mockReset().mockResolvedValue({ items: [] })
    listVarsMock.mockReset().mockResolvedValue({ items: [] })
    listExecsMock.mockReset().mockResolvedValue({ items: [{ id: "exec-1", activityId: "n1" }] })
  })

  afterEach(() => {
    cleanup()
  })

  it("loads instance, falls back from definitionVersionId to definitionId, and exposes viewer state", async () => {
    const { result } = renderHook(() => useWorkflowInstanceExecutionViewer("inst-1"), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => {
      expect(result.current.instance?.id).toBe("inst-1")
      expect(result.current.definition?.definitionId).toBe("def-1")
    })
    expect(getDefByDefIdMock).toHaveBeenCalledWith(
      expect.objectContaining({
        path: { definitionId: "def-1" },
        query: { versionOptions: "SpecificVersion:2" },
      })
    )
  })

  it("disables activity executions query when no node is selected and fetches when selected", async () => {
    const disabled = renderHook(
      () =>
        useWorkflowActivityExecutions({
          instanceId: "inst-1",
          selectedNodeId: null,
          selectedActivityNodeId: null,
        }),
      { wrapper: createQueryWrapper() }
    )
    expect(disabled.result.current.fetchStatus).toBe("idle")

    const active = renderHook(
      () =>
        useWorkflowActivityExecutions({
          instanceId: "inst-1",
          selectedNodeId: "n1",
          selectedActivityNodeId: null,
        }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => {
      expect(active.result.current.data).toHaveLength(1)
    })
  })
})

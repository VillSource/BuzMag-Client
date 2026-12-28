// @vitest-environment jsdom
import * as React from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  useStudioSerializationActions,
  type StudioSerializationOptions,
} from "@/hooks/use-studio-serialization-actions"

const mocks = vi.hoisted(() => ({
  buildHydratedKey: vi.fn(
    (model: LinkedWorkflowDefinitionModel) => `key:${model.id ?? "none"}:${model.version ?? 0}`
  ),
  mergeSavedDraftModel: vi.fn(
    (
      _prev: LinkedWorkflowDefinitionModel | null,
      next: LinkedWorkflowDefinitionModel,
      isLatestTick: boolean
    ) => ({
      ...next,
      description: isLatestTick ? next.description : "stale-merged",
    })
  ),
  parseRawWorkflowJson: vi.fn(),
  scheduleElkHydration: vi.fn(),
  parseWorkflowDefinitionModel: vi.fn(),
  buildSerializedModelWithPath: vi.fn(),
}))

vi.mock("@/hooks/use-workflow-auto-save", () => ({
  buildHydratedKey: mocks.buildHydratedKey,
  mergeSavedDraftModel: mocks.mergeSavedDraftModel,
  parseRawWorkflowJson: mocks.parseRawWorkflowJson,
}))

vi.mock("@/hooks/use-workflow-elk-layout", () => ({
  scheduleElkHydration: mocks.scheduleElkHydration,
}))

vi.mock("@/lib/workflows/elsa-api-parsers", () => ({
  parseWorkflowDefinitionModel: mocks.parseWorkflowDefinitionModel,
}))

vi.mock("@/lib/workflows/elsa-subworkflow", () => ({
  buildSerializedModelWithPath: mocks.buildSerializedModelWithPath,
}))

function makeOptions(overrides: Partial<StudioSerializationOptions> = {}): {
  options: StudioSerializationOptions
  queryClient: QueryClient
  wrapper: React.FC<{ children: React.ReactNode }>
  setDraftModel: ReturnType<typeof vi.fn>
  resetSubflowPath: ReturnType<typeof vi.fn>
  markSaved: ReturnType<typeof vi.fn>
  recordSnapshot: ReturnType<typeof vi.fn>
  saveDefinition: ReturnType<typeof vi.fn>
} {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children)

  const setDraftModel = vi.fn()
  const resetSubflowPath = vi.fn()
  const markSaved = vi.fn()
  const recordSnapshot = vi.fn()
  const saveDefinition = vi.fn()
  const hydratedKeyRef = { current: "initial" }

  const graphState = {
    nodes: [{ id: "n1" }],
    rawNodes: [{ id: "raw-n1" }],
    edges: [{ id: "e1" }],
    viewport: { x: 1, y: 2, zoom: 1 },
    layoutDirection: "TB",
    setNodes: vi.fn(),
    setEdges: vi.fn(),
    attachEdgeCallbacks: vi.fn((edges: unknown) => edges),
    setActiveKind: vi.fn(),
    setIsEditableFlowchart: vi.fn(),
    setLayoutDirection: vi.fn(),
    setSelectedNodeId: vi.fn(),
    setSelectedEdgeId: vi.fn(),
    bumpElkLayoutTick: vi.fn(),
  } as unknown as StudioSerializationOptions["graphState"]

  const history = {
    changeTickRef: { current: 5 },
    recordSnapshot,
    markSaved,
  } as unknown as StudioSerializationOptions["history"]

  const mutations = {
    saveDefinition,
  } as unknown as StudioSerializationOptions["mutations"]

  const baseOptions: StudioSerializationOptions = {
    definitionId: "def-1",
    draftModel: {
      id: "def-1",
      definitionId: "def-1",
      version: 1,
      name: "Initial Flow",
      isPublished: false,
    },
    setDraftModel: setDraftModel as StudioSerializationOptions["setDraftModel"],
    subflowPath: [],
    descriptorMap: new Map<string, ActivityDescriptor>(),
    graphState,
    history,
    mutations,
    hydratedKeyRef,
    resetSubflowPath,
    ...overrides,
  }

  return {
    options: baseOptions,
    queryClient,
    wrapper,
    setDraftModel,
    resetSubflowPath,
    markSaved,
    recordSnapshot,
    saveDefinition,
  }
}

describe("useStudioSerializationActions (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it("buildSerializedModel returns null when draftModel is null and serializes when present", () => {
    const nullCtx = makeOptions({ draftModel: null })
    const { result: nullResult } = renderHook(
      () => useStudioSerializationActions(nullCtx.options),
      { wrapper: nullCtx.wrapper }
    )
    expect(nullResult.current.buildSerializedModel()).toBeNull()
    expect(mocks.buildSerializedModelWithPath).not.toHaveBeenCalled()

    const serialized = { id: "def-1", name: "Serialized Flow" }
    mocks.buildSerializedModelWithPath.mockReturnValue(serialized)
    const ctx = makeOptions()
    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    expect(result.current.buildSerializedModel()).toBe(serialized)
    expect(mocks.buildSerializedModelWithPath).toHaveBeenCalledWith({
      definition: ctx.options.draftModel,
      path: ctx.options.subflowPath,
      nodes: ctx.options.graphState.nodes,
      edges: ctx.options.graphState.edges,
      viewport: ctx.options.graphState.viewport,
      layoutDirection: ctx.options.graphState.layoutDirection,
    })
  })

  it("applyRawJsonToCanvas returns false for invalid JSON without mutating canvas or history", () => {
    mocks.parseRawWorkflowJson.mockReturnValue(null)
    const ctx = makeOptions()
    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    let applied = true
    act(() => {
      applied = result.current.applyRawJsonToCanvas("{invalid")
    })

    expect(applied).toBe(false)
    expect(ctx.recordSnapshot).not.toHaveBeenCalled()
    expect(ctx.setDraftModel).not.toHaveBeenCalled()
    expect(ctx.resetSubflowPath).not.toHaveBeenCalled()
    expect(mocks.scheduleElkHydration).not.toHaveBeenCalled()
  })

  it("applyRawJsonToCanvas records snapshot, merges parsed model, resets subflow path, and schedules layout", () => {
    const parsedGraph = {
      nodes: [{ id: "next-n1" }],
      edges: [{ id: "next-e1" }],
      kind: "flowchart",
      isEditableFlowchart: true,
      layoutDirection: "LR",
    }
    mocks.parseRawWorkflowJson.mockReturnValue({
      parsed: { name: "Updated Flow", version: 2 },
      nextGraph: parsedGraph,
    })

    const ctx = makeOptions()
    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    let applied = false
    act(() => {
      applied = result.current.applyRawJsonToCanvas('{"name":"Updated Flow"}')
    })

    expect(applied).toBe(true)
    expect(ctx.recordSnapshot).toHaveBeenCalledWith({
      nodes: ctx.options.graphState.rawNodes,
      edges: ctx.options.graphState.edges,
    })

    const updater = ctx.setDraftModel.mock.calls[0]?.[0] as (
      prev: LinkedWorkflowDefinitionModel | null
    ) => LinkedWorkflowDefinitionModel
    expect(updater(ctx.options.draftModel)).toMatchObject({
      id: "def-1",
      name: "Updated Flow",
      version: 2,
    })

    expect(ctx.resetSubflowPath).toHaveBeenCalledTimes(1)
    expect(ctx.options.graphState.setNodes).toHaveBeenCalledWith(parsedGraph.nodes)
    expect(ctx.options.graphState.setEdges).toHaveBeenCalledWith(parsedGraph.edges)
    expect(ctx.options.graphState.setActiveKind).toHaveBeenCalledWith("flowchart")
    expect(ctx.options.graphState.setIsEditableFlowchart).toHaveBeenCalledWith(true)
    expect(ctx.options.graphState.setLayoutDirection).toHaveBeenCalledWith("LR")
    expect(ctx.options.graphState.setSelectedNodeId).toHaveBeenCalledWith(null)
    expect(ctx.options.graphState.setSelectedEdgeId).toHaveBeenCalledWith(null)
    expect(mocks.scheduleElkHydration).toHaveBeenCalledWith({
      parsed: parsedGraph,
      setNodes: ctx.options.graphState.setNodes,
      setEdges: ctx.options.graphState.setEdges,
      attachEdgeCallbacks: ctx.options.graphState.attachEdgeCallbacks,
      onLayoutComplete: ctx.options.graphState.bumpElkLayoutTick,
    })
  })

  it("saveDraftForTick no-ops when draftModel is null", async () => {
    const ctx = makeOptions({ draftModel: null })
    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await act(async () => {
      await result.current.saveDraftForTick(3)
    })

    expect(ctx.saveDefinition).not.toHaveBeenCalled()
    expect(ctx.markSaved).not.toHaveBeenCalled()
  })

  it("saveDraftForTick syncs cache, merges draft with tick freshness flag, and marks saved", async () => {
    const serialized: LinkedWorkflowDefinitionModel = { id: "def-1", version: 1, name: "Draft" }
    const savedModel: LinkedWorkflowDefinitionModel = {
      id: "def-1",
      version: 2,
      name: "Saved",
      description: "server-desc",
    }
    mocks.buildSerializedModelWithPath.mockReturnValue(serialized)
    mocks.parseWorkflowDefinitionModel.mockReturnValue(savedModel)

    const ctx = makeOptions()
    ctx.saveDefinition.mockResolvedValue({ raw: true })

    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await act(async () => {
      await result.current.saveDraftForTick(5)
    })

    expect(ctx.saveDefinition).toHaveBeenCalledWith({ model: serialized, publish: false })
    expect(ctx.options.hydratedKeyRef.current).toBe("key:def-1:2")
    expect(
      ctx.queryClient.getQueryData(["elsa-workflow-definition-detail", "def-1", "Latest"])
    ).toEqual(savedModel)

    const updater = ctx.setDraftModel.mock.calls[0]?.[0] as (
      prev: LinkedWorkflowDefinitionModel | null
    ) => LinkedWorkflowDefinitionModel
    expect(updater(ctx.options.draftModel).description).toBe("server-desc")
    expect(ctx.markSaved).toHaveBeenCalledWith(5)
  })

  it("saveDraftForTick still marks saved when parsed response is null", async () => {
    mocks.buildSerializedModelWithPath.mockReturnValue({ id: "def-1" })
    mocks.parseWorkflowDefinitionModel.mockReturnValue(null)
    const ctx = makeOptions()
    ctx.saveDefinition.mockResolvedValue({})

    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await act(async () => {
      await result.current.saveDraftForTick(2)
    })

    expect(ctx.setDraftModel).not.toHaveBeenCalled()
    expect(ctx.markSaved).toHaveBeenCalledWith(2)
  })

  it("saveDraftForTick propagates rejection and does not call markSaved when save fails", async () => {
    mocks.buildSerializedModelWithPath.mockReturnValue({ id: "def-1" })
    const ctx = makeOptions()
    ctx.saveDefinition.mockRejectedValue(new Error("network down"))

    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await expect(
      act(async () => {
        await result.current.saveDraftForTick(5)
      })
    ).rejects.toThrow("network down")
    expect(ctx.markSaved).not.toHaveBeenCalled()
  })

  it("handleSave falls back to merged model with isPublished=true when publishing and response is unparseable", async () => {
    const serialized: LinkedWorkflowDefinitionModel = { id: "def-1", name: "Publish Me" }
    mocks.buildSerializedModelWithPath.mockReturnValue(serialized)
    mocks.parseWorkflowDefinitionModel.mockReturnValue(null)

    const ctx = makeOptions()
    ctx.saveDefinition.mockResolvedValue({})

    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await act(async () => {
      await result.current.handleSave(true)
    })

    const expectedFallback = {
      ...ctx.options.draftModel,
      ...serialized,
      isPublished: true,
    }
    expect(ctx.saveDefinition).toHaveBeenCalledWith({ model: serialized, publish: true })
    expect(ctx.setDraftModel).toHaveBeenCalledWith(expectedFallback)
    expect(
      ctx.queryClient.getQueryData(["elsa-workflow-definition-detail", "def-1", "Latest"])
    ).toEqual(expectedFallback)
    expect(ctx.markSaved).toHaveBeenCalledWith(5)
  })

  it("handleSave no-ops when draftModel is null", async () => {
    const ctx = makeOptions({ draftModel: null })
    const { result } = renderHook(() => useStudioSerializationActions(ctx.options), {
      wrapper: ctx.wrapper,
    })

    await act(async () => {
      await result.current.handleSave(false)
    })

    expect(ctx.saveDefinition).not.toHaveBeenCalled()
    expect(ctx.markSaved).not.toHaveBeenCalled()
  })
})

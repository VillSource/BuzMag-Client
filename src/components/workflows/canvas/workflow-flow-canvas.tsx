import * as React from "react"
import {
  Background,
  BackgroundVariant,
  type Connection,
  Controls,
  MiniMap,
  type OnEdgesChange,
  type OnNodesChange,
  PanOnScrollMode,
  ReactFlow,
  type Viewport,
} from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { ElsaActivityNode } from "@/components/workflows/canvas/elsa-activity-node"
import { ElsaDeletableEdge } from "@/components/workflows/canvas/elsa-deletable-edge"
import { ElsaSequenceStepNode } from "@/components/workflows/canvas/elsa-sequence-step-node"
import { ElsaStateNode } from "@/components/workflows/canvas/elsa-state-node"
import {
  EMPTY_COPY_BY_KIND,
  FIT_VIEW_OPTIONS,
  LayoutInternalsSync,
  useCanvasInteractions,
  wrapLayoutTrigger,
} from "@/components/workflows/canvas/workflow-flow-canvas-helpers"
import {
  CanvasEmptyOverlay,
  CanvasFloatingToolbar,
} from "@/components/workflows/canvas/workflow-flow-toolbar"
import { useFlowWheelGestures } from "@/hooks/use-flow-wheel-gestures"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export {
  ELSA_ACTIVITY_DRAG_MIME,
  ELSA_STATE_DRAG_MIME,
} from "@/components/workflows/canvas/workflow-flow-canvas-helpers"

const NODE_TYPES = {
  elsaActivity: ElsaActivityNode,
  elsaSequenceStep: ElsaSequenceStepNode,
  elsaState: ElsaStateNode,
}
const EDGE_TYPES = { elsaEdge: ElsaDeletableEdge }
const MIN_ZOOM = 0.25
const MAX_ZOOM = 2

export interface WorkflowFlowCanvasProps {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  canvasKey?: string
  layoutSyncKey?: number
  workflowKind?: ElsaWorkflowKind
  readOnly?: boolean
  defaultViewport?: Viewport
  focusNodeId?: string | null
  focusKey?: number
  showMiniMapDefault?: boolean
  layoutDirection?: WorkflowLayoutDirection
  canUndo?: boolean
  canRedo?: boolean
  descriptorMap?: Map<string, ActivityDescriptor>
  emptyTitle?: string
  emptyDescription?: string
  canvasOverlay?: React.ReactNode
  onNodesChange?: OnNodesChange<ElsaCanvasNode>
  onEdgesChange?: OnEdgesChange<ElsaCanvasEdge>
  onNodeDragStop?: () => void
  onConnect?: (connection: Connection) => void
  onSelectNode?: (nodeId: string | null) => void
  onSelectEdge?: (edgeId: string | null) => void
  onDropActivity?: (
    descriptor: ActivityDescriptor,
    position: { x: number; y: number }
  ) => void
  onDropState?: (position: { x: number; y: number }) => void
  onAutoLayout?: (direction: WorkflowLayoutDirection) => void | Promise<void>
  onChangeLayoutDirection?: (
    direction: WorkflowLayoutDirection
  ) => void | Promise<void>
  onUndo?: () => void
  onRedo?: () => void
  onViewportChange?: (viewport: Viewport) => void
}

function resolveCanvasFlags(props: WorkflowFlowCanvasProps) {
  const readOnly = Boolean(props.readOnly)
  const workflowKind = props.workflowKind ?? "flowchart"
  const layoutDirection =
    props.layoutDirection ?? (workflowKind === "sequence" ? "TB" : "LR")
  const hasFocusNode = Boolean(props.focusNodeId)
  return {
    readOnly,
    workflowKind,
    layoutDirection,
    hasFocusNode,
    shouldFitView: !props.defaultViewport && !hasFocusNode,
    emptyCopy: EMPTY_COPY_BY_KIND[workflowKind],
  }
}

export function WorkflowFlowCanvas(props: Readonly<WorkflowFlowCanvasProps>) {
  const { readOnly, workflowKind, layoutDirection, hasFocusNode, shouldFitView, emptyCopy } =
    resolveCanvasFlags(props)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const viewportMemoryRef = React.useRef<Map<string, Viewport>>(new Map())
  const [showMiniMap, setShowMiniMap] = React.useState(Boolean(props.showMiniMapDefault))
  const [layoutTick, setLayoutTick] = React.useState(0)
  const bumpLayoutTick = () => setLayoutTick((tick) => tick + 1)
  const resolvedCanvasKey = props.canvasKey ?? "__default__"

  useFlowWheelGestures({ containerRef, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM })

  const { handleDragOver, handleDrop, fitView } = useCanvasInteractions({
    nodes: props.nodes,
    focusNodeId: props.focusNodeId,
    focusKey: props.focusKey,
    readOnly,
    descriptorMap: props.descriptorMap,
    onDropActivity: props.onDropActivity,
    onDropState: props.onDropState,
  })
  const nodeIdsKey = props.nodes.map((n) => n.id).join("\0")

  return (
    <div
      ref={containerRef}
      className="relative flex min-h-0 min-w-0 flex-1 overscroll-none bg-muted/20"
    >
      <ReactFlow
        nodes={props.nodes}
        edges={props.edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        defaultViewport={props.defaultViewport}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        fitView={shouldFitView}
        fitViewOptions={FIT_VIEW_OPTIONS}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly && workflowKind !== "sequence"}
        elementsSelectable
        panOnScroll
        panOnScrollMode={PanOnScrollMode.Free}
        panOnScrollSpeed={0.8}
        zoomOnPinch
        deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
        onNodesChange={props.onNodesChange}
        onEdgesChange={props.onEdgesChange}
        onNodeDragStop={() => props.onNodeDragStop?.()}
        onNodesDelete={() => props.onNodeDragStop?.()}
        onEdgesDelete={() => props.onNodeDragStop?.()}
        onConnect={props.onConnect}
        onNodeClick={(_, node) => props.onSelectNode?.(node.id)}
        onEdgeClick={(_, edge) => { if (props.onSelectEdge && !edge.data?.isSequenceLink) props.onSelectEdge(edge.id) }}
        onPaneClick={() => { props.onSelectNode?.(null); props.onSelectEdge?.(null) }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onMoveEnd={(_, vp) => { viewportMemoryRef.current.set(resolvedCanvasKey, vp); props.onViewportChange?.(vp) }}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
        <Controls showInteractive={!readOnly} fitViewOptions={FIT_VIEW_OPTIONS} className="!rounded-xl !shadow-xs" />
        {showMiniMap && <MiniMap pannable zoomable className="!rounded-xl !border !border-border !shadow-sm" />}
        <LayoutInternalsSync
          canvasKey={resolvedCanvasKey}
          syncKey={`${layoutDirection}:${layoutTick}:${props.layoutSyncKey ?? 0}`}
          nodeIdsKey={nodeIdsKey}
          skipInitialFit={hasFocusNode}
          viewportMemoryRef={viewportMemoryRef}
          onViewportChange={props.onViewportChange}
        />
        <CanvasFloatingToolbar
          readOnly={readOnly}
          hasNodes={props.nodes.length > 0}
          layoutDirection={layoutDirection}
          canUndo={Boolean(props.canUndo)}
          canRedo={Boolean(props.canRedo)}
          showMiniMap={showMiniMap}
          onToggleMiniMap={() => setShowMiniMap((v) => !v)}
          onFitView={fitView}
          onAutoLayout={wrapLayoutTrigger(props.onAutoLayout, bumpLayoutTick)}
          onChangeLayoutDirection={wrapLayoutTrigger(props.onChangeLayoutDirection, bumpLayoutTick)}
          onUndo={props.onUndo}
          onRedo={props.onRedo}
        />
        {props.canvasOverlay}
      </ReactFlow>
      {props.nodes.length === 0 && (
        <CanvasEmptyOverlay
          title={props.emptyTitle ?? emptyCopy.title}
          description={props.emptyDescription ?? emptyCopy.description}
        />
      )}
    </div>
  )
}

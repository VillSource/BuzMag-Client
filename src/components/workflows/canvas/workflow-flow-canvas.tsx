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
  useReactFlow,
  useUpdateNodeInternals,
  type Viewport,
} from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import { ElsaActivityNode } from "@/components/workflows/canvas/elsa-activity-node"
import { ElsaDeletableEdge } from "@/components/workflows/canvas/elsa-deletable-edge"
import { ElsaSequenceStepNode } from "@/components/workflows/canvas/elsa-sequence-step-node"
import { ElsaStateNode } from "@/components/workflows/canvas/elsa-state-node"
import {
  CanvasEmptyOverlay,
  CanvasFloatingToolbar,
} from "@/components/workflows/canvas/workflow-flow-toolbar"
import { useFlowWheelGestures } from "@/hooks/use-flow-wheel-gestures"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export const ELSA_ACTIVITY_DRAG_MIME = "application/x-elsa-activity-type"

const NODE_TYPES = {
  elsaActivity: ElsaActivityNode,
  elsaSequenceStep: ElsaSequenceStepNode,
  elsaState: ElsaStateNode,
}
const EDGE_TYPES = { elsaEdge: ElsaDeletableEdge }
const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const FIT_VIEW_OPTIONS = {
  padding: { top: "72px", right: "56px", bottom: "56px", left: "56px" },
  maxZoom: 1.1,
} as const

export interface WorkflowFlowCanvasProps {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  readOnly?: boolean
  defaultViewport?: Viewport
  focusNodeId?: string | null
  showMiniMapDefault?: boolean
  layoutDirection?: WorkflowLayoutDirection
  canUndo?: boolean
  canRedo?: boolean
  descriptorMap?: Map<string, ActivityDescriptor>
  emptyTitle?: string
  emptyDescription?: string
  onNodesChange?: OnNodesChange<ElsaCanvasNode>
  onEdgesChange?: OnEdgesChange<ElsaCanvasEdge>
  onNodeDragStop?: () => void
  onConnect?: (connection: Connection) => void
  onSelectNode?: (nodeId: string | null) => void
  onDropActivity?: (
    descriptor: ActivityDescriptor,
    position: { x: number; y: number }
  ) => void
  onAutoLayout?: (direction: WorkflowLayoutDirection) => void | Promise<void>
  onChangeLayoutDirection?: (
    direction: WorkflowLayoutDirection
  ) => void | Promise<void>
  onUndo?: () => void
  onRedo?: () => void
  onViewportChange?: (viewport: Viewport) => void
}

function useCanvasInteractions(options: {
  nodes: ElsaCanvasNode[]
  focusNodeId?: string | null
  readOnly: boolean
  descriptorMap?: Map<string, ActivityDescriptor>
  onDropActivity?: (
    descriptor: ActivityDescriptor,
    position: { x: number; y: number }
  ) => void
}) {
  const { nodes, focusNodeId, readOnly, descriptorMap, onDropActivity } =
    options
  const reactFlow = useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>()

  React.useEffect(() => {
    if (!focusNodeId) return
    const target = nodes.find((n) => n.id === focusNodeId)
    if (!target) return
    void reactFlow.setCenter(target.position.x + 128, target.position.y + 48, {
      zoom: 1,
      duration: 320,
    })
  }, [focusNodeId, nodes, reactFlow])

  const handleDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
  }, [])

  const handleDrop = React.useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      if (readOnly || !onDropActivity || !descriptorMap) return
      const descriptor = descriptorMap.get(
        event.dataTransfer.getData(ELSA_ACTIVITY_DRAG_MIME)
      )
      if (!descriptor) return
      onDropActivity(
        descriptor,
        reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
      )
    },
    [descriptorMap, onDropActivity, reactFlow, readOnly]
  )

  const fitView = React.useCallback(() => {
    void reactFlow.fitView({ ...FIT_VIEW_OPTIONS, duration: 260 })
  }, [reactFlow])

  return { handleDragOver, handleDrop, fitView }
}

function LayoutInternalsSync({
  syncKey,
  nodeIdsKey,
  fitView,
}: {
  syncKey: string
  nodeIdsKey: string
  fitView: () => void
}) {
  const updateNodeInternals = useUpdateNodeInternals()
  const prevSyncKeyRef = React.useRef(syncKey)

  React.useEffect(() => {
    if (prevSyncKeyRef.current === syncKey) return
    prevSyncKeyRef.current = syncKey
    const ids = nodeIdsKey ? nodeIdsKey.split("\0") : []
    const rafId = window.requestAnimationFrame(() => {
      if (ids.length > 0) updateNodeInternals(ids)
      window.setTimeout(fitView, 60)
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [fitView, nodeIdsKey, syncKey, updateNodeInternals])

  return null
}

function wrapLayoutTrigger(
  handler:
    | ((direction: WorkflowLayoutDirection) => void | Promise<void>)
    | undefined,
  onTrigger: () => void
): ((direction: WorkflowLayoutDirection) => void) | undefined {
  if (!handler) return undefined
  return (direction) => {
    void Promise.resolve(handler(direction)).then(onTrigger)
  }
}

export function WorkflowFlowCanvas(props: WorkflowFlowCanvasProps) {
  const readOnly = Boolean(props.readOnly)
  const layoutDirection = props.layoutDirection ?? "LR"
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [showMiniMap, setShowMiniMap] = React.useState(Boolean(props.showMiniMapDefault))
  const [layoutTick, setLayoutTick] = React.useState(0)
  const bumpLayoutTick = () => setLayoutTick((tick) => tick + 1)

  useFlowWheelGestures({ containerRef, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM })

  const { handleDragOver, handleDrop, fitView } = useCanvasInteractions({
    nodes: props.nodes,
    focusNodeId: props.focusNodeId,
    readOnly,
    descriptorMap: props.descriptorMap,
    onDropActivity: props.onDropActivity,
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
        fitView={!props.defaultViewport}
        fitViewOptions={FIT_VIEW_OPTIONS}
        nodesDraggable={!readOnly}
        nodesConnectable={!readOnly}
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
        onPaneClick={() => props.onSelectNode?.(null)}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onMoveEnd={(_, vp) => props.onViewportChange?.(vp)}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
        <Controls
          showInteractive={!readOnly}
          fitViewOptions={FIT_VIEW_OPTIONS}
          className="!rounded-xl !shadow-xs"
        />
        {showMiniMap && (
          <MiniMap pannable zoomable className="!rounded-xl !border !border-border !shadow-sm" />
        )}
        <LayoutInternalsSync
          syncKey={`${layoutDirection}:${layoutTick}`}
          nodeIdsKey={nodeIdsKey}
          fitView={fitView}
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
      </ReactFlow>

      {props.nodes.length === 0 && (
        <CanvasEmptyOverlay
          title={props.emptyTitle ?? "Empty workflow canvas"}
          description={
            props.emptyDescription ??
            "Drag an activity from the toolbox or tap + Activity to start building."
          }
        />
      )}
    </div>
  )
}

import type { Edge, Node, Viewport } from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ActivityStatusKey } from "@/api/generated/types/ActivityStatus"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import type { LinkedWorkflowDefinitionSummary } from "@/api/generated/types/LinkedWorkflowDefinitionSummary"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import type { WorkflowStatusKey } from "@/api/generated/types/WorkflowStatus"
import type { WorkflowSubStatusKey } from "@/api/generated/types/WorkflowSubStatus"

export interface ElsaExpressionBlock {
  type: string
  value?: unknown
}

export interface ElsaWrappedInput {
  typeName?: string
  expression?: ElsaExpressionBlock
  memoryReference?: { id: string }
}

export interface ElsaDesignerPoint {
  x: number
  y: number
}

export interface ElsaDesignerMetadata {
  position?: ElsaDesignerPoint
  size?: { width: number; height: number }
  pan?: ElsaDesignerPoint
  zoom?: number
  layoutDirection?: "LR" | "TB"
}

export interface ElsaActivityJson extends Record<string, unknown> {
  id: string
  nodeId?: string
  name?: string | null
  type: string
  version?: number
  customProperties?: Record<string, unknown>
  metadata?: {
    designer?: ElsaDesignerMetadata
    [key: string]: unknown
  }
}

export interface ElsaConnectionEndpoint {
  activity: string
  port?: string
}

export interface ElsaConnectionJson {
  source: ElsaConnectionEndpoint | string
  target: ElsaConnectionEndpoint | string
  sourcePort?: string
  targetPort?: string
}

export interface ElsaFlowchartRootJson extends ElsaActivityJson {
  type: "Elsa.Flowchart"
  activities: ElsaActivityJson[]
  connections: ElsaConnectionJson[]
  start?: string | null
}

export interface SwitchCaseItem {
  label: string
  condition: ElsaExpressionBlock
}

export interface ResolvedActivityPort {
  name: string
  displayName: string
  tone?: "default" | "success" | "danger" | "warning"
}

export type CategoryIconKey =
  | "globe"
  | "git-branch"
  | "repeat"
  | "clock"
  | "terminal"
  | "mail"
  | "code"
  | "database"
  | "zap"
  | "box"

export interface CategoryVisualMeta {
  categoryLabel: string
  iconKey: CategoryIconKey
  headerBgClass: string
  iconTextClass: string
  badgeClass: string
}

export interface ActivityExecutionOverlay {
  activityId: string
  activityNodeId?: string
  status: ActivityStatusKey
  executionCount: number
  completedCount?: number
  canceledCount?: number
  runningCount?: number
  hasBookmarks: boolean
  isActivelyBookmarked?: boolean
  faultCount: number
  startedAt?: string
  completedAt?: string | null
  durationMs?: number | null
}

export type ElsaCanvasNodeType =
  | "elsaActivity"
  | "elsaSequenceStep"
  | "elsaState"

export interface ElsaCanvasNodeData extends Record<string, unknown> {
  activity: ElsaActivityJson
  descriptor?: ActivityDescriptor
  label: string
  subtitle: string
  categoryVisual: CategoryVisualMeta
  hasTargetPort: boolean
  outputPorts: ResolvedActivityPort[]
  canStartWorkflow: boolean
  readOnly: boolean
  execution?: ActivityExecutionOverlay
  inspectMeta?: NodeInspectMeta
  isHighlightedStep?: boolean
  sequenceMeta?: ElsaSequenceStepMeta
  stateMeta?: ElsaStateNodeMeta
}

export interface ElsaEdgeRouteData {
  source: ElsaDesignerPoint
  target: ElsaDesignerPoint
  bendPoints: ElsaDesignerPoint[]
}

export interface ElsaCanvasEdgeData extends Record<string, unknown> {
  portLabel?: string
  showPortLabel?: boolean
  portIndex?: number
  portCount?: number
  elkRoute?: ElsaEdgeRouteData
  readOnly?: boolean
  isExecutedPath?: boolean
  isActiveRunningPath?: boolean
  isSequenceLink?: boolean
  isStateTransition?: boolean
  transition?: ElsaStateMachineTransitionJson
  hasTrigger?: boolean
  hasCondition?: boolean
  hasAction?: boolean
  hasFaultedSubflow?: boolean
  inspectMeta?: EdgeInspectMeta
  onSelectEdge?: (edgeId: string) => void
  onDeleteEdge?: (edgeId: string) => void
}

export type ElsaCanvasNode = Node<ElsaCanvasNodeData, ElsaCanvasNodeType>
export type ElsaCanvasEdge = Edge<ElsaCanvasEdgeData, "elsaEdge">

export type WorkflowLayoutDirection = "LR" | "TB"

export interface DeserializedWorkflowGraph {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  viewport?: Viewport
  isEditableFlowchart: boolean
  rootType: string
  kind: ElsaWorkflowKind
  layoutDirection: WorkflowLayoutDirection
  needsAutoLayout?: boolean
}

export interface WorkflowLabelModel {
  id: string
  name: string
  description: string
  color: string
}

export interface SelectOptionItem {
  label: string
  value: string
  description?: string
}

export interface WorkflowDefinitionListFilters {
  page: number
  pageSize: number
  searchTerm: string
  statusFilter: "all" | "published" | "draft"
  labelId: string
}

export interface WorkflowInstanceListFilters {
  page: number
  pageSize: number
  searchTerm: string
  status: "all" | WorkflowStatusKey
  subStatus: "all" | WorkflowSubStatusKey
  definitionId: string
}

export interface PagedWorkflowDefinitions {
  items: LinkedWorkflowDefinitionSummary[]
  totalCount: number
}

export interface PagedWorkflowInstances {
  items: WorkflowInstanceSummary[]
  totalCount: number
}

export interface WorkflowRunRequestPayload {
  definitionId: string
  mode: "execute" | "dispatch"
  correlationId?: string
  versionOptions?: "Latest" | "Published"
  inputJson?: string
}

import type {
  EdgeInspectMeta,
  ExecutionStoryMilestone,
  ExecutionStoryRunDetail,
  InspectEdgeStatus,
  InspectExecutionStatus,
  InspectHoverTarget,
  NodeInspectMeta,
  WaitingActionSummary,
  WorkflowExecutionSummary,
  WorkflowInspectViewMode,
  WorkflowJourneyStep,
} from "@/lib/workflows/workflow-inspect-types"
import type {
  ElsaSequenceStepMeta,
  ElsaStateMachineState,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransition,
  ElsaStateMachineTransitionJson,
  ElsaStateNodeMeta,
  ElsaWorkflowKind,
} from "@/lib/workflows/workflow-multi-kind-types"

export type {
  EdgeInspectMeta,
  ElsaSequenceStepMeta,
  ElsaStateMachineState,
  ElsaStateMachineStateJson,
  ElsaStateMachineTransition,
  ElsaStateMachineTransitionJson,
  ElsaStateNodeMeta,
  ElsaWorkflowKind,
  ExecutionStoryMilestone,
  ExecutionStoryRunDetail,
  InspectEdgeStatus,
  InspectExecutionStatus,
  InspectHoverTarget,
  NodeInspectMeta,
  WaitingActionSummary,
  WorkflowExecutionSummary,
  WorkflowInspectViewMode,
  WorkflowJourneyStep,
}

export type StudioInspectorTab =
  | "node"
  | "properties"
  | "io"
  | "variables"
  | "versions"
  | "json"

export type ResolvedDefinitionModel = LinkedWorkflowDefinitionModel

export type InspectExecutionStatus =
  | "completed"
  | "waiting"
  | "running"
  | "faulted"
  | "unreached"

export type InspectEdgeStatus =
  | "taken"
  | "waiting"
  | "running"
  | "faulted"
  | "unreached"

export type WorkflowInspectViewMode = "map" | "path" | "journey"

export interface InspectHoverTarget {
  nodeId?: string | null
  edgeId?: string | null
}

export interface WaitingActionSummary {
  id: string
  label: string
  kind: "user" | "timer" | "event"
  edgeId?: string
  targetState?: string
  detail?: string
  startedAt?: string
}

export interface NodeInspectMeta {
  status: InspectExecutionStatus
  visitOrder?: number
  visitCount: number
  durationMs?: number | null
  waitingActions?: WaitingActionSummary[]
  faultMessage?: string
  isHovered?: boolean
}

export interface EdgeInspectMeta {
  status: InspectEdgeStatus
  stepOrder?: number
  firedCount?: number
  canceledCount?: number
  displayLabel: string
  isHovered?: boolean
}

export interface ExecutionStoryRunDetail {
  id: string
  runNumber: number
  status: InspectExecutionStatus
  startedAt?: string
  completedAt?: string | null
  durationMs?: number | null
  detail?: string
  activityId?: string
}

export interface ExecutionStoryMilestone {
  id: string
  order: number
  title: string
  subtitle?: string
  status: InspectExecutionStatus
  nodeId?: string
  edgeId?: string
  fromLabel?: string
  toLabel?: string
  count: number
  startedAt?: string
  completedAt?: string | null
  durationMs?: number | null
  isLoopGroup?: boolean
  runs?: ExecutionStoryRunDetail[]
  waitingActions?: WaitingActionSummary[]
  hasSubflow?: boolean
  faultMessage?: string
}

export interface WorkflowJourneyStep {
  id: string
  order: number
  label: string
  status: InspectExecutionStatus
  nodeId: string
  visitCount: number
}

export interface WorkflowExecutionSummary {
  status: InspectExecutionStatus
  headline: string
  subtext: string
  unitLabel: "states" | "steps"
  visitedCount: number
  totalCount: number
  currentNodeId: string | null
  faultedNodeId: string | null
  waitingActions: WaitingActionSummary[]
  journeySteps: WorkflowJourneyStep[]
}

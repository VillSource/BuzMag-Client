import type {
  ElsaActivityJson,
  ElsaDesignerMetadata,
  ElsaExpressionBlock,
  ElsaWrappedInput,
} from "@/lib/workflows/workflow-types"

export type ElsaWorkflowKind = "flowchart" | "sequence" | "statemachine"

export interface ElsaStateMachineStateJson {
  name: string
  entry?: ElsaActivityJson | null
  exit?: ElsaActivityJson | null
  isInitial?: boolean
  metadata?: {
    designer?: ElsaDesignerMetadata
    [key: string]: unknown
  }
}

export interface ElsaStateMachineTransitionJson {
  name?: string | null
  displayName?: string | null
  from: string
  to: string
  trigger?: ElsaActivityJson | null
  condition?: ElsaWrappedInput | null
  action?: ElsaActivityJson | null
  metadata?: Record<string, unknown>
}

export interface ElsaStateMachineTransition {
  id: string
  event?: string | null
  source: string
  target: string
  condition?: ElsaExpressionBlock
  metadata?: {
    displayText?: string
    [key: string]: unknown
  }
}

export interface ElsaStateMachineState extends ElsaActivityJson {
  name: string
  isInitial?: boolean
  isFinal?: boolean
  entry?: ElsaActivityJson | null
  exit?: ElsaActivityJson | null
}

export interface ElsaSequenceStepMeta {
  stepIndex: number
  totalSteps: number
  onMoveStep?: (nodeId: string, direction: "up" | "down") => void
  onInsertAfter?: (nodeId: string) => void
  onCloneNode?: (nodeId: string) => void
  onDeleteNode?: (nodeId: string) => void
}

export interface ElsaStateNodeMeta {
  isInitial: boolean
  isFinal: boolean
  outboundCount: number
  isDimmed?: boolean
  onSetInitial?: (stateId: string) => void
  onAddTransitionFrom?: (stateId: string) => void
  onCloneState?: (stateId: string) => void
  onDeleteState?: (stateId: string) => void
}

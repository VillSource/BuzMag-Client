import type { ActivityDescriptor } from '@/core/api/generated/types/ActivityDescriptor';
import type { ActivityExecutionRecord } from '@/core/api/generated/types/ActivityExecutionRecord';
import type { ActivityExecutionRecordSummary } from '@/core/api/generated/types/ActivityExecutionRecordSummary';
import type { ActivityIncident } from '@/core/api/generated/types/ActivityIncident';
import type { ActivityStatusKey } from '@/core/api/generated/types/ActivityStatus';
import type { Bookmark } from '@/core/api/generated/types/Bookmark';
import type { CommitStrategyDescriptor } from '@/core/api/generated/types/CommitStrategyDescriptor';
import type { DashboardOverview } from '@/core/api/generated/types/DashboardOverview';
import type { ExpressionDescriptorModel } from '@/core/api/generated/types/ExpressionDescriptorModel';
import type { IActivity } from '@/core/api/generated/types/IActivity';
import type { IncidentStrategyDescriptor } from '@/core/api/generated/types/IncidentStrategyDescriptor';
import type { InputDefinition } from '@/core/api/generated/types/InputDefinition';
import type { InputDescriptor } from '@/core/api/generated/types/InputDescriptor';
import type { LinkedWorkflowDefinitionModel } from '@/core/api/generated/types/LinkedWorkflowDefinitionModel';
import type { LinkedWorkflowDefinitionSummary } from '@/core/api/generated/types/LinkedWorkflowDefinitionSummary';
import type { LogPersistenceStrategyDescriptor } from '@/core/api/generated/types/LogPersistenceStrategyDescriptor';
import type { OutputDefinition } from '@/core/api/generated/types/OutputDefinition';
import type { OutputDescriptor } from '@/core/api/generated/types/OutputDescriptor';
import type { PagedListResponseOfLinkedWorkflowDefinitionSummary } from '@/core/api/generated/types/PagedListResponseOfLinkedWorkflowDefinitionSummary';
import type { Port } from '@/core/api/generated/types/Port';
import type { ResolvedVariableModel } from '@/core/api/generated/types/ResolvedVariableModel';
import type { SaveWorkflowDefinitionRequest } from '@/core/api/generated/types/SaveWorkflowDefinitionRequest';
import type { VariableDefinition } from '@/core/api/generated/types/VariableDefinition';
import type { WorkflowActivationStrategyDescriptor } from '@/core/api/generated/types/WorkflowActivationStrategyDescriptor';
import type { WorkflowDefinitionModel } from '@/core/api/generated/types/WorkflowDefinitionModel';
import type { WorkflowExecutionLogRecord } from '@/core/api/generated/types/WorkflowExecutionLogRecord';
import type { WorkflowInstanceModel } from '@/core/api/generated/types/WorkflowInstanceModel';
import type { WorkflowInstanceSummary } from '@/core/api/generated/types/WorkflowInstanceSummary';
import type { WorkflowOptions } from '@/core/api/generated/types/WorkflowOptions';
import type { WorkflowState } from '@/core/api/generated/types/WorkflowState';
import type { WorkflowStatusKey } from '@/core/api/generated/types/WorkflowStatus';
import type { WorkflowSubStatusKey } from '@/core/api/generated/types/WorkflowSubStatus';

export type {
  ActivityDescriptor,
  ActivityExecutionRecord,
  ActivityExecutionRecordSummary,
  ActivityIncident,
  ActivityStatusKey,
  Bookmark,
  CommitStrategyDescriptor,
  DashboardOverview,
  ExpressionDescriptorModel,
  IActivity,
  IncidentStrategyDescriptor,
  InputDefinition,
  InputDescriptor,
  LinkedWorkflowDefinitionModel,
  LinkedWorkflowDefinitionSummary,
  LogPersistenceStrategyDescriptor,
  OutputDefinition,
  OutputDescriptor,
  PagedListResponseOfLinkedWorkflowDefinitionSummary,
  Port,
  ResolvedVariableModel,
  SaveWorkflowDefinitionRequest,
  VariableDefinition,
  WorkflowActivationStrategyDescriptor,
  WorkflowDefinitionModel,
  WorkflowExecutionLogRecord,
  WorkflowInstanceModel,
  WorkflowInstanceSummary,
  WorkflowOptions,
  WorkflowState,
  WorkflowStatusKey,
  WorkflowSubStatusKey,
};

export interface ElsaListResponse<TItem> {
  items: TItem[];
  count?: number | string;
  totalCount?: number | string;
}

export interface VariableTypeDescriptor {
  typeName: string;
  displayName: string;
  category: string;
  description?: string | null;
}

export interface StorageDriverDescriptor {
  typeName: string;
  displayName: string;
  priority: number;
  deprecated: boolean;
}

export interface WorkflowLabelModel {
  id: string;
  name: string;
  normalizedName?: string;
  description?: string | null;
  color?: string | null;
}

export interface ElsaExpression {
  type: string;
  value?: unknown;
}

export interface ElsaWrappedInput {
  typeName: string;
  expression: ElsaExpression;
  memoryReference?: { id: string } | null;
}

export interface ElsaBoundOutput {
  typeName: string;
  memoryReference: { id: string };
}

export interface ElsaFlowSwitchCase {
  label: string;
  condition: ElsaExpression;
}

export interface ElsaDesignerMetadata {
  position?: { x: number; y: number };
  size?: { width: number; height: number };
}

export interface ElsaActivityMetadata {
  designer?: ElsaDesignerMetadata;
  displayText?: string;
  description?: string;
  isFinal?: boolean;
  finalStates?: string[];
  finalStateIds?: string[];
  [key: string]: unknown;
}

export interface ElsaActivityCustomProperties {
  canStartWorkflow?: boolean;
  runAsynchronously?: boolean;
  commitStrategyName?: string;
  logPersistenceMode?: unknown;
  notFoundConnections?: unknown[];
  isFinal?: boolean;
  finalStates?: string[];
  finalStateIds?: string[];
  [key: string]: unknown;
}

export interface ElsaFlowchartActivity extends Omit<IActivity, 'metadata' | 'customProperties'> {
  id: string;
  nodeId: string;
  name?: string | null;
  type: string;
  version?: number;
  customProperties?: ElsaActivityCustomProperties;
  metadata?: ElsaActivityMetadata;
  activities?: ElsaFlowchartActivity[];
  connections?: ElsaConnection[];
  [key: string]: unknown;
}

export interface ElsaConnectionEndpoint {
  activity: string;
  port?: string;
}

export interface ElsaConnection {
  source: ElsaConnectionEndpoint;
  target: ElsaConnectionEndpoint;
  vertices?: Array<{ x: number; y: number }>;
}

export type ElsaWorkflowKind = 'flowchart' | 'sequence' | 'statemachine';

export type ElsaRootTypeName = 'Elsa.Flowchart' | 'Elsa.Sequence' | 'Elsa.StateMachine';

export interface ElsaFlowchartRoot extends ElsaFlowchartActivity {
  type: 'Elsa.Flowchart';
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
}

export interface ElsaSequenceRoot extends ElsaFlowchartActivity {
  type: 'Elsa.Sequence';
  activities: ElsaFlowchartActivity[];
}

export interface ElsaStateMachineState {
  id: string;
  nodeId: string;
  name: string;
  type: 'Elsa.StateMachineState' | string;
  version?: number;
  isInitial?: boolean;
  isFinal?: boolean;
  entry?: ElsaFlowchartActivity | null;
  exit?: ElsaFlowchartActivity | null;
  customProperties?: ElsaActivityCustomProperties;
  metadata?: ElsaActivityMetadata;
  [key: string]: unknown;
}

export interface ElsaStateMachineTransition {
  id: string;
  name?: string | null;
  displayName?: string | null;
  from: string;
  to: string;
  sourceState?: string;
  targetState?: string;
  order?: number;
  trigger?: ElsaFlowchartActivity | null;
  condition?: ElsaExpression | null;
  action?: ElsaFlowchartActivity | null;
  metadata?: ElsaActivityMetadata;
  [key: string]: unknown;
}

export interface ElsaStateMachineRoot extends ElsaFlowchartActivity {
  type: 'Elsa.StateMachine';
  initialState?: string | null;
  states: ElsaStateMachineState[];
  transitions: ElsaStateMachineTransition[];
}

export interface ResolvedPortDefinition {
  name: string;
  displayName: string;
  type: 'Flow' | 'Embedded';
}

export interface NodeExecutionTelemetry {
  activityId: string;
  activityNodeId: string;
  status: ActivityStatusKey;
  executionCount: number;
  faultCount: number;
  hasBookmarks: boolean;
  startedAt?: string;
  completedAt?: string | null;
  durationMs: number | null;
  latestRecord?: ActivityExecutionRecord;
  records: ActivityExecutionRecord[];
  logs: WorkflowExecutionLogRecord[];
}

export interface ElsaFlowNodeData extends Record<string, unknown> {
  activity: ElsaFlowchartActivity;
  descriptor?: ActivityDescriptor;
  outboundPorts: ResolvedPortDefinition[];
  variables: VariableDefinition[];
  execution?: NodeExecutionTelemetry;
  readOnly?: boolean;
  onDeleteNode?: (nodeId: string) => void;
  onCloneNode?: (nodeId: string) => void;
}

export interface ElsaSequenceStepNodeData extends ElsaFlowNodeData {
  stepIndex: number;
  totalSteps: number;
  onMoveStep?: (nodeId: string, direction: 'up' | 'down') => void;
  onInsertAfter?: (insertIndex: number) => void;
}

export interface ElsaGroupNodeData extends ElsaFlowNodeData {
  isSlot?: boolean;
  slotKey?: string;
  slotLabel?: string;
  ownerActivityId?: string;
  childCount: number;
  collapsed?: boolean;
  isSequenceStep?: boolean;
  stepIndex?: number;
  totalSteps?: number;
  onMoveStep?: (nodeId: string, direction: 'up' | 'down') => void;
  onInsertAfter?: (insertIndex: number) => void;
  onToggleCollapse?: (nodeId: string) => void;
  onResizeGroup?: (nodeId: string, size: { width: number; height: number }) => void;
}

export interface ElsaStateNodeData extends Record<string, unknown> {
  state: ElsaStateMachineState;
  isInitial: boolean;
  isFinal: boolean;
  outboundCount: number;
  execution?: NodeExecutionTelemetry;
  readOnly?: boolean;
  onSetInitial?: (stateId: string) => void;
  onToggleFinal?: (stateId: string) => void;
  onCloneState?: (stateId: string) => void;
  onDeleteState?: (stateId: string) => void;
}

export interface ElsaFlowEdgeData extends Record<string, unknown> {
  sourcePort: string;
  targetPort: string;
  readOnly?: boolean;
  isExecuted?: boolean;
  onDeleteEdge?: (edgeId: string) => void;
}

export interface ElsaTransitionEdgeData extends Record<string, unknown> {
  transition: ElsaStateMachineTransition;
  orderIndex: number;
  parallelIndex: number;
  parallelCount: number;
  readOnly?: boolean;
  isExecuted?: boolean;
  onSelectTransition?: (transitionId: string) => void;
  onDeleteTransition?: (transitionId: string) => void;
}

export interface ActivityOptionItem {
  text: string;
  value: string;
}

export interface WorkflowStudioDraftState {
  definitionId: string;
  id: string;
  version: number;
  toolVersion: string;
  name: string;
  description: string;
  workflowKind: ElsaWorkflowKind;
  rootType: ElsaRootTypeName;
  isPublished: boolean;
  isReadonly: boolean;
  usableAsActivity: boolean;
  autoUpdateConsumingWorkflows: boolean;
  activationStrategyType: string;
  incidentStrategyType: string;
  commitStrategyName: string;
  outcomes: string[];
  labelIds: string[];
  variables: VariableDefinition[];
  inputs: InputDefinition[];
  outputs: OutputDefinition[];
  rootId: string;
  rootNodeId: string;
  rootName: string;
  rootCustomProperties: ElsaActivityCustomProperties;
  modelCustomProperties?: Record<string, unknown>;
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
  initialState: string;
  states: ElsaStateMachineState[];
  transitions: ElsaStateMachineTransition[];
}

export type WorkflowExecutionVersionOption =
  | 'Published'
  | 'Latest'
  | 'LatestOrPublished'
  | 'Draft';

export interface WorkflowExecuteResult {
  workflowState?: WorkflowState | null;
  workflowInstanceId?: string;
  status?: WorkflowStatusKey;
  subStatus?: WorkflowSubStatusKey;
  incidents?: ActivityIncident[];
  bookmarks?: Bookmark[];
  input?: Record<string, unknown> | null;
  output?: Record<string, unknown> | null;
}

/**
 * UI Convert adapter: React Flow (`nodes[]`, `edges[]`) <-> Studio draft <-> Elsa root activity.
 * The heavy lifting lives in `utils/flowchart-mapper.ts`; this module is the stable, discoverable entry point.
 */
import {
  buildNodeTelemetryMap,
  computeNestedAutoLayout,
  computeSequencePositions,
  computeStateMachinePositions,
  computeTopologicalPositions,
  draftStateToReactFlow,
  syncFlowNodesToTree,
  syncStateNodesToDraft,
  type DraftToReactFlowHandlers,
  type ElsaStudioEdge,
  type ElsaStudioNode,
} from '@/modules/workflows/utils/flowchart-mapper';

export const elsaUiAdapter = {
  draftToReactFlow: draftStateToReactFlow,
  syncNodesToTree: syncFlowNodesToTree,
  syncStateNodesToDraft,
  telemetry: buildNodeTelemetryMap,
  layout: {
    topological: computeTopologicalPositions,
    nested: computeNestedAutoLayout,
    sequence: computeSequencePositions,
    stateMachine: computeStateMachinePositions,
  },
} as const;

export type { DraftToReactFlowHandlers, ElsaStudioEdge, ElsaStudioNode };

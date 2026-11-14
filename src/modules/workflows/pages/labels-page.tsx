import { WorkflowPageScaffold } from '@/modules/workflows/components/workflow-page-scaffold';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

export default function WorkflowLabelsPage(props: WorkspacePageProps) {
  return (
    <WorkflowPageScaffold
      {...props}
      detail="Curate the label taxonomy that classifies workflow definitions and runs: names, namespaces and semantic colours. This scaffold ships the route, access guard and layout — the label store, pickers and rename flow are yours to add."
      metrics={['Labels', 'In use', 'Unused', 'Namespaces']}
      panels={[
        {
          title: 'Label catalogue',
          description: 'All labels with their namespace, usage count and colour token.',
          body: 'table',
        },
        {
          title: 'Label editor',
          description: 'Create or rename a label, then assign it to definitions and runs.',
          body: 'form',
        },
      ]}
      scope={[
        'Create, rename and archive labels per namespace.',
        'Attach labels to definitions and running instances.',
        'Filter boards and queues by label.',
        'Keep colours on semantic tokens rather than raw hex values.',
      ]}
    />
  );
}

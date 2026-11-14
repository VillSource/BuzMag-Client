import { WorkflowPageScaffold } from '@/modules/workflows/components/workflow-page-scaffold';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

export default function WorkflowDefinitionsPage(props: WorkspacePageProps) {
  return (
    <WorkflowPageScaffold
      {...props}
      detail="Author and version the definitions that drive every business process: states, ordered steps, transitions and guards. This scaffold ships the route, access guard and layout — the definition data layer, editor and detail drawer are yours to add."
      metrics={['Definitions', 'Published versions', 'Draft changes', 'Average steps']}
      panels={[
        {
          title: 'Definition catalogue',
          description: 'Every definition with its owning process, latest version and publish state.',
          body: 'table',
        },
        {
          title: 'Version history',
          description: 'Publishing trail for the selected definition, newest first.',
          body: 'timeline',
        },
      ]}
      scope={[
        'Create, edit and retire workflow definitions.',
        'Model states, ordered steps and the transitions between them.',
        'Publish a new version without breaking instances already running.',
        'Inspect the guard and condition attached to each transition.',
      ]}
    />
  );
}

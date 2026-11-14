import { WorkflowPageScaffold } from '@/modules/workflows/components/workflow-page-scaffold';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

export default function WorkflowRunningPage(props: WorkspacePageProps) {
  return (
    <WorkflowPageScaffold
      {...props}
      detail="Monitor live workflow instances: what is moving, where it is stuck and how long each stage takes. This scaffold ships the route, access guard and layout — the run feed, stage funnel and drill-down drawer are yours to add."
      metrics={['Active runs', 'Blocked', 'Completed today', 'Average cycle time']}
      panels={[
        {
          title: 'Active runs',
          description: 'Live instances with their current step, assignee and elapsed time.',
          body: 'table',
        },
        {
          title: 'Stage funnel',
          description: 'How many runs sit at each stage of the definition right now.',
          body: 'list',
        },
      ]}
      scope={[
        'Read the live run feed without losing URL state.',
        'Open a run detail drawer through ?inspectId=.',
        'Highlight blocked and SLA-breached runs.',
        'Retry, reassign or cancel a step with an audit trail.',
      ]}
    />
  );
}

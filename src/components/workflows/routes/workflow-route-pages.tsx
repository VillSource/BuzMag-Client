import { Outlet, useParams } from "@tanstack/react-router"
import { WorkflowDefinitionsWorkspace } from "@/components/workflows/definitions/definitions-workspace"
import { WorkflowLabelsWorkspace } from "@/components/workflows/labels/labels-workspace"
import { WorkflowInstanceExecutionWorkspace } from "@/components/workflows/running/instance-execution-workspace"
import { WorkflowInstancesWorkspace } from "@/components/workflows/running/instances-workspace"
import { WorkflowStudioWorkspace } from "@/components/workflows/studio/workflow-studio-workspace"

export function WorkflowsLayoutRoute() {
  return <Outlet />
}

export function WorkflowDefinitionsRoute() {
  return <WorkflowDefinitionsWorkspace />
}

export function WorkflowStudioRoute() {
  const { definitionId } = useParams({
    from: "/workflows/definitions/$definitionId",
  })
  return <WorkflowStudioWorkspace key={definitionId} definitionId={definitionId} />
}

export function WorkflowRunningRoute() {
  return <WorkflowInstancesWorkspace />
}

export function WorkflowInstanceExecutionRoute() {
  const { instanceId } = useParams({
    from: "/workflows/running/$instanceId",
  })
  return <WorkflowInstanceExecutionWorkspace instanceId={instanceId} />
}

export function WorkflowLabelsRoute() {
  return <WorkflowLabelsWorkspace />
}

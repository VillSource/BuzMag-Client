import { Outlet, useParams, useSearch } from "@tanstack/react-router"
import { ApprovalTaskDetailPage } from "@/components/approvals/approval-task-detail-page"
import { AwaitingTasksWorkspace } from "@/components/approvals/awaiting-tasks-workspace"
import { MyTasksWorkspace } from "@/components/approvals/my-tasks-workspace"

export function ApprovalsLayoutRoute() {
  return <Outlet />
}

export function AwaitingTasksRoutePage() {
  return <AwaitingTasksWorkspace />
}

export function MyTasksRoutePage() {
  return <MyTasksWorkspace />
}

export function ApprovalTaskDetailRoutePage() {
  const { taskId } = useParams({ from: "/approvals/tasks/$taskId" })
  const { from, assignmentId } = useSearch({ from: "/approvals/tasks/$taskId" })
  return <ApprovalTaskDetailPage taskId={taskId} assignmentId={assignmentId} fromList={from} />
}

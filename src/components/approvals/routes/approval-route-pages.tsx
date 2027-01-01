import { ApprovalLists, useApprovalLists } from "@/hooks/use-approval-filters"
import { useApprovalScope } from "@/hooks/use-approval-scope"
import { Outlet, useLocation, useParams, useSearch } from "@tanstack/react-router"
import { ApprovalTaskDetailPage } from "@/components/approvals/approval-task-detail-page"
import { ApprovalWorkspace } from "../approval-workspace"

export function ApprovalsLayoutRoute() {
  const { scope } = useApprovalScope()
  return <ListState key={JSON.stringify(scope)} />
}
function ListState() {
  const lists = useApprovalLists()
  const pathname = useLocation({ select: (location) => location.pathname })
  return (
    <ApprovalLists.Provider value={lists}>
      <div key={pathname} className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </div>
    </ApprovalLists.Provider>
  )
}

export function AwaitingTasksRoutePage() {
  return <ApprovalWorkspace view="inbox" />
}

export function ReviewedTasksRoutePage() {
  return <ApprovalWorkspace view="history" />
}

export function MyTasksRoutePage() {
  return <ApprovalWorkspace view="mine" />
}

export function SubmittedForMeRoutePage() {
  return <ApprovalWorkspace view="forMe" />
}

export function ApprovalTaskDetailRoutePage() {
  const { taskId } = useParams({ from: "/approvals/tasks/$taskId" })
  const { from, assignmentId } = useSearch({ from: "/approvals/tasks/$taskId" })
  return (
    <ApprovalTaskDetailPage
      key={taskId}
      documentRefId={taskId}
      reviewRefId={assignmentId}
      fromList={from}
    />
  )
}

import { isApprovalListId, type ApprovalListId } from "@/lib/approvals/approval-types"
import { createFileRoute } from "@tanstack/react-router"
import { ApprovalTaskDetailRoutePage } from "@/components/approvals/routes/approval-route-pages"

interface ApprovalTaskDetailSearch {
  from?: ApprovalListId
  assignmentId?: string
}

function validateTaskDetailSearch(search: Record<string, unknown>): ApprovalTaskDetailSearch {
  const result: ApprovalTaskDetailSearch = {}
  if (isApprovalListId(search.from)) {
    result.from = search.from
  }
  if (typeof search.assignmentId === "string" && search.assignmentId.trim().length > 0) {
    result.assignmentId = search.assignmentId.trim()
  }
  return result
}

export const Route = createFileRoute("/approvals/tasks/$taskId")({
  validateSearch: validateTaskDetailSearch,
  component: ApprovalTaskDetailRoutePage,
})

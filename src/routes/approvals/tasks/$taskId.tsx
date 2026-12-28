import { createFileRoute } from "@tanstack/react-router"
import { ApprovalTaskDetailRoutePage } from "@/components/approvals/routes/approval-route-pages"

interface ApprovalTaskDetailSearch {
  from?: "awaiting" | "my-tasks"
  assignmentId?: string
}

function validateTaskDetailSearch(search: Record<string, unknown>): ApprovalTaskDetailSearch {
  const result: ApprovalTaskDetailSearch = {}
  if (search.from === "awaiting" || search.from === "my-tasks") {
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

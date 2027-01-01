import { createContext, useContext, useState } from "react"
import type { ApprovalFilters } from "@/lib/approvals/approval-types"

function initial(view: ApprovalFilters["view"]): ApprovalFilters {
  return {
    view,
    scope: "All",
    keyword: "",
    source: "",
    documentType: "",
    overdue: false,
    page: 1,
    size: 20,
  }
}

export function useApprovalLists() {
  const inbox = useState(() => initial("inbox"))
  const mine = useState(() => initial("mine"))
  const forMe = useState(() => initial("forMe"))
  const history = useState(() => initial("history"))
  return { inbox, mine, forMe, history }
}
export const ApprovalLists = createContext<ReturnType<typeof useApprovalLists> | null>(null)

export function useApprovalFilters(view: ApprovalFilters["view"]) {
  const lists = useContext(ApprovalLists)
  const local = useState(() => initial(view))
  const [filters, setFilters] = lists?.[view] ?? local
  const change = (update: Partial<ApprovalFilters>) =>
    setFilters((previous) => ({ ...previous, page: 1, ...update }))
  const reset = () => setFilters({ ...initial(view), size: filters.size })
  const extra = Number(Boolean(filters.source)) + Number(Boolean(filters.documentType))
  const [expanded, setExpanded] = useState(extra > 0)
  const active = Boolean(
    extra || filters.keyword || filters.status || filters.overdue || filters.scope !== "All"
  )
  return { filters, change, reset, active, extra, expanded, setExpanded }
}

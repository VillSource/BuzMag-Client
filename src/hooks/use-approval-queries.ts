import { listApprovalInboxHistory } from "@/api/generated/clients/approvals/listApprovalInboxHistory"
import { useQuery } from "@tanstack/react-query"
import { listApprovalInbox } from "@/api/generated/clients/approvals/listApprovalInbox"
import { listApprovalsSubmittedForMe } from "@/api/generated/clients/approvals/listApprovalsSubmittedForMe"
import { listMySubmittedApprovals } from "@/api/generated/clients/approvals/listMySubmittedApprovals"
import { getApprovalInboxCount } from "@/api/generated/clients/approvals/getApprovalInboxCount"
import { getApprovalDocumentDetail } from "@/api/generated/clients/approvals/getApprovalDocumentDetail"
import { getApprovalLogs } from "@/api/generated/clients/approvals/getApprovalLogs"
import { getAvailableApprovalActions } from "@/api/generated/clients/approvals/getAvailableApprovalActions"
import { getApprovalBySource } from "@/api/generated/clients/approvals/getApprovalBySource"
import { useApprovalScope } from "./use-approval-scope"
import { approvalQueryKeys as keys } from "@/lib/approvals/approval-query-keys"
import type { ApprovalFilters } from "@/lib/approvals/approval-types"
import { classifyApprovalActionError } from "@/lib/approvals/approval-api-parsers"
import { parseOpenReviewCount } from "@/lib/approvals/approval-snapshot-parsers"

function retry(count: number, error: unknown) {
  const { status } = classifyApprovalActionError(error)
  return count < 1 && (!status || status >= 500)
}

export async function loadApprovals(filters: ApprovalFilters) {
  const query = {
    Keyword: filters.keyword.trim() || undefined,
    Source: filters.source.trim() || undefined,
    DocumentType: filters.documentType.trim() || undefined,
    PageNumber: filters.page,
    PageSize: filters.size,
  }
  if (filters.view === "inbox") {
    return listApprovalInbox({ query: { ...query, OverdueOnly: filters.overdue } }).unwrap()
  }
  const submissions = { ...query, Status: filters.status }
  if (filters.view === "history") {
    return listApprovalInboxHistory({
      query: { ...submissions, ReviewStatus: "Reviewed" },
    }).unwrap()
  }
  if (filters.view === "forMe") return listApprovalsSubmittedForMe({ query: submissions }).unwrap()
  return listMySubmittedApprovals({ query: { ...submissions, Scope: filters.scope } }).unwrap()
}

export function useApprovals(filters: ApprovalFilters) {
  const { scope, isReady } = useApprovalScope()
  return useQuery({
    queryKey: keys.list(scope, filters),
    queryFn: () => loadApprovals(filters),
    enabled: isReady,
    retry,
    refetchOnWindowFocus: true,
  })
}

export function useApprovalCounts(enabled = true) {
  const { scope, isReady } = useApprovalScope()
  return useQuery({
    queryKey: keys.counts(scope),
    queryFn: () => getApprovalInboxCount().unwrap(),
    enabled: isReady && enabled,
    staleTime: 30000,
    retry: false,
    refetchOnWindowFocus: true,
  })
}

export function useAwaitingApprovalCountQuery(enabled = true) {
  const counts = useApprovalCounts(enabled)
  return { ...counts, data: counts.data && parseOpenReviewCount(counts.data.totalPending) }
}

export function useApprovalDocument(documentRefId: string, includeActions = true) {
  const { scope, isReady } = useApprovalScope()
  const key = keys.document(scope, documentRefId)
  const path = { documentRefId }
  const options = { enabled: isReady && !!documentRefId, retry, refetchOnWindowFocus: true }
  const detail = useQuery({
    ...options,
    queryKey: key,
    queryFn: () => getApprovalDocumentDetail({ path }).unwrap(),
  })
  const actions = useQuery({
    ...options,
    enabled: options.enabled && includeActions,
    queryKey: [...key, "actions"],
    queryFn: () => getAvailableApprovalActions({ path }).unwrap(),
  })
  const logs = useQuery({
    ...options,
    queryKey: [...key, "logs"],
    queryFn: () => getApprovalLogs({ path }).unwrap(),
  })
  return { detail, actions, logs }
}

export function useLatestApproval(path: {
  source: string
  documentType: string
  documentNo: string
}) {
  const { scope, isReady } = useApprovalScope()
  return useQuery({
    queryKey: [...keys.scope(scope), "latest", path],
    enabled: false,
    retry,
    queryFn: () => {
      if (!isReady) throw new Error("Missing approval scope")
      return getApprovalBySource({ path }).unwrap()
    },
  })
}

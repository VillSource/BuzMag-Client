import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useApproveLeaveRequest } from "@/api/generated/hooks/leave/useApproveLeaveRequest"
import { useCancelLeaveRequest } from "@/api/generated/hooks/leave/useCancelLeaveRequest"
import { useCreateLeaveRequestDraft } from "@/api/generated/hooks/leave/useCreateLeaveRequestDraft"
import {
  getLeaveRequestByRefIdQueryKey,
  useGetLeaveRequestByRefId,
} from "@/api/generated/hooks/leave/useGetLeaveRequestByRefId"
import { usePreviewLeaveRequest } from "@/api/generated/hooks/leave/usePreviewLeaveRequest"
import { useRejectLeaveRequest } from "@/api/generated/hooks/leave/useRejectLeaveRequest"
import { useReturnLeaveRequest } from "@/api/generated/hooks/leave/useReturnLeaveRequest"
import {
  searchLeaveRequestsQueryKey,
  useSearchLeaveRequests,
} from "@/api/generated/hooks/leave/useSearchLeaveRequests"
import { useSubmitLeaveRequest } from "@/api/generated/hooks/leave/useSubmitLeaveRequest"
import { useUpdateLeaveRequestDraft } from "@/api/generated/hooks/leave/useUpdateLeaveRequestDraft"
import type { ApproveLeaveRequestBody } from "@/api/generated/types/ApproveLeaveRequestBody"
import type { CancelLeaveRequestBody } from "@/api/generated/types/CancelLeaveRequestBody"
import type { CreateLeaveRequestDraftCommand } from "@/api/generated/types/CreateLeaveRequestDraftCommand"
import type { LeaveOutcomeResultDto } from "@/api/generated/types/LeaveOutcomeResultDto"
import type { PreviewLeaveRequestQuery } from "@/api/generated/types/PreviewLeaveRequestQuery"
import type { RejectLeaveRequestBody } from "@/api/generated/types/RejectLeaveRequestBody"
import type { ReturnLeaveRequestBody } from "@/api/generated/types/ReturnLeaveRequestBody"
import type { SubmitLeaveRequestBody } from "@/api/generated/types/SubmitLeaveRequestBody"
import type { UpdateLeaveRequestDraftRequest } from "@/api/generated/types/UpdateLeaveRequestDraftRequest"
import { toast } from "@/components/ui/toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export function useLeaveRequestsListQuery(params: {
  pageNumber: number
  pageSize?: number
  employeeId?: string | null
  leaveTypeId?: string | null
  status?: string | null
  policyYear?: number
  fromDate?: string
  toDate?: string
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchLeaveRequests(
    {
      query: {
        EmployeeRefId: params.employeeId || undefined,
        LeaveTypeRefId: params.leaveTypeId || undefined,
        Status: params.status || undefined,
        PolicyYear: params.policyYear,
        FromDate: params.fromDate || undefined,
        ToDate: params.toDate || undefined,
        PageNumber: params.pageNumber,
        PageSize: pageSize,
      },
    },
    { query: { staleTime: 20 * 1000 } }
  )
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, params.pageNumber, pageSize),
    [params.pageNumber, pageSize, query.data]
  )
  return { ...query, paged }
}

export function useLeaveRequestDetailQuery(refId: string | null) {
  return useGetLeaveRequestByRefId(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId), staleTime: 15 * 1000 } }
  )
}

function useInvalidateLeaveRequests() {
  const qc = useQueryClient()
  return React.useCallback(
    (refId?: string) => {
      void qc.invalidateQueries({ queryKey: searchLeaveRequestsQueryKey() })
      if (refId) {
        void qc.invalidateQueries({
          queryKey: getLeaveRequestByRefIdQueryKey({ path: { refId } }),
        })
      }
      void qc.invalidateQueries({
        predicate: (q) =>
          Array.isArray(q.queryKey) &&
          typeof q.queryKey[0] === "object" &&
          q.queryKey[0] !== null &&
          "url" in q.queryKey[0] &&
          String((q.queryKey[0] as { url?: string }).url).includes("/leave/balances"),
      })
    },
    [qc]
  )
}

const onErr = (title: string) => (e: unknown) =>
  toast.add({ type: "error", title, description: formatOrgError(e, "Request failed.") })

function notifyOutcome(title: string, res: LeaveOutcomeResultDto) {
  if (res.applied) {
    toast.add({ type: "success", title })
  } else {
    toast.add({
      type: "info",
      title: i18n.t("people.toast.k709363b9b6"),
      description: res.message || `Current status is ${res.status}.`,
    })
  }
}

export function useLeaveRequestMutations() {
  const inv = useInvalidateLeaveRequests()
  const ok = (title: string) => (_: unknown, v?: { path?: { refId?: string } }) => {
    inv(v?.path?.refId)
    toast.add({ type: "success", title })
  }
  const okOutcome =
    (title: string) => (res: LeaveOutcomeResultDto, v?: { path?: { refId?: string } }) => {
      inv(v?.path?.refId)
      notifyOutcome(title, res)
    }

  const createDraft = useCreateLeaveRequestDraft({
    mutation: { onSuccess: ok("Leave draft saved"), onError: onErr("Save draft failed") },
  })
  const updateDraft = useUpdateLeaveRequestDraft({
    mutation: { onSuccess: ok("Leave draft updated"), onError: onErr("Update failed") },
  })
  const submit = useSubmitLeaveRequest({
    mutation: { onSuccess: ok("Leave request submitted"), onError: onErr("Submit failed") },
  })
  const approve = useApproveLeaveRequest({
    mutation: { onSuccess: okOutcome("Leave request approved"), onError: onErr("Approve failed") },
  })
  const reject = useRejectLeaveRequest({
    mutation: { onSuccess: okOutcome("Leave request rejected"), onError: onErr("Reject failed") },
  })
  const returnReq = useReturnLeaveRequest({
    mutation: { onSuccess: okOutcome("Leave request returned"), onError: onErr("Return failed") },
  })
  const cancel = useCancelLeaveRequest({
    mutation: { onSuccess: okOutcome("Leave request cancelled"), onError: onErr("Cancel failed") },
  })
  const previewMutation = usePreviewLeaveRequest()
  const previewMutateAsync = previewMutation.mutateAsync
  const preview = React.useCallback(
    (body: PreviewLeaveRequestQuery) => previewMutateAsync({ body }),
    [previewMutateAsync]
  )

  return {
    createDraft: (body: CreateLeaveRequestDraftCommand) => createDraft.mutateAsync({ body }),
    updateDraft: (refId: string, body: UpdateLeaveRequestDraftRequest) =>
      updateDraft.mutateAsync({ path: { refId }, body }),
    submit: (refId: string, body?: SubmitLeaveRequestBody) =>
      submit.mutateAsync({ path: { refId }, body }),
    approve: (refId: string, body: ApproveLeaveRequestBody) =>
      approve.mutateAsync({ path: { refId }, body }),
    reject: (refId: string, body: RejectLeaveRequestBody) =>
      reject.mutateAsync({ path: { refId }, body }),
    returnRequest: (refId: string, body: ReturnLeaveRequestBody) =>
      returnReq.mutateAsync({ path: { refId }, body }),
    cancel: (refId: string, body?: CancelLeaveRequestBody) =>
      cancel.mutateAsync({ path: { refId }, body }),
    preview,
    isSaving: createDraft.isPending || updateDraft.isPending || submit.isPending,
    isActing:
      approve.isPending ||
      reject.isPending ||
      returnReq.isPending ||
      cancel.isPending ||
      submit.isPending,
  }
}

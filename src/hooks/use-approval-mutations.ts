import { useMutation, useQueryClient } from "@tanstack/react-query"
import { triggerWorkflowUserAction } from "@/api/generated/clients/workflows/triggerWorkflowUserAction"
import type { TriggerUserActionRequest } from "@/api/generated/types/TriggerUserActionRequest"
import type { TriggerUserActionResponse } from "@/api/generated/types/TriggerUserActionResponse"
import { toast } from "@/components/ui/toast"
import { useApprovalScope } from "@/hooks/use-approval-scope"
import i18n from "@/lib/i18n"
import { classifyApprovalActionError } from "@/lib/approvals/approval-api-parsers"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import { useAuth } from "@/lib/auth"

export interface SubmitApprovalActionVariables {
  instanceId: string
  action: string
  assignmentRefId?: string | null
  comment?: string
}

function buildTriggerBody(variables: SubmitApprovalActionVariables): TriggerUserActionRequest {
  const body: TriggerUserActionRequest = {
    instanceId: variables.instanceId,
    action: variables.action,
  }
  const trimmedAssignment = variables.assignmentRefId?.trim()
  if (trimmedAssignment) {
    body.assignmentRefId = trimmedAssignment
  }
  const trimmedComment = variables.comment?.trim()
  if (trimmedComment) {
    body.payload = { comment: trimmedComment }
  }
  return body
}

export function useTriggerApprovalActionMutation() {
  const queryClient = useQueryClient()
  const { scope } = useApprovalScope()
  const { signIn } = useAuth()

  const refreshApprovalCaches = (instanceId: string) => {
    void queryClient.invalidateQueries({
      queryKey: approvalQueryKeys.awaitingRoot(scope),
    })
    void queryClient.invalidateQueries({
      queryKey: approvalQueryKeys.myTasksRoot(scope),
    })
    void queryClient.invalidateQueries({
      queryKey: approvalQueryKeys.userActions(scope, instanceId),
    })
  }

  return useMutation<TriggerUserActionResponse, unknown, SubmitApprovalActionVariables>({
    retry: false,
    mutationFn: (variables) =>
      triggerWorkflowUserAction({
        body: buildTriggerBody(variables),
        throwOnError: true,
      }).unwrap(),
    onSuccess: (response, variables) => {
      refreshApprovalCaches(variables.instanceId)
      if (response.dispatched) {
        toast.add({
          type: "success",
          title: i18n.t("workflows.text.decision_submitted"),
        })
        return
      }
      toast.add({
        type: "warning",
        title: i18n.t("workflows.text.action_not_applied"),
        description: i18n.t("workflows.text.action_not_applied_description"),
      })
    },
    onError: (error, variables) => {
      const classified = classifyApprovalActionError(error, "workflows.text.submit_decision_error")
      refreshApprovalCaches(variables.instanceId)

      if (classified.kind === "unauthorized") {
        toast.add({
          type: "error",
          title: i18n.t("workflows.text.sign_in_required"),
          description: classified.message,
        })
        void signIn()
        return
      }

      toast.add({
        type: "error",
        title: i18n.t(
          classified.kind === "forbidden"
            ? "workflows.text.access_denied"
            : "workflows.text.decision_failed"
        ),
        description: classified.message,
      })
    },
  })
}

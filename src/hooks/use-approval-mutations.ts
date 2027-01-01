import { useMutation, useQueryClient } from "@tanstack/react-query"
import { submitApprovalAction } from "@/api/generated/clients/approvals/submitApprovalAction"
import { addApprovalComment } from "@/api/generated/clients/approvals/addApprovalComment"
import { withdrawApprovalDocument } from "@/api/generated/clients/approvals/withdrawApprovalDocument"
import { toast } from "@/components/ui/toast"
import { useApprovalScope } from "./use-approval-scope"
import i18n from "@/lib/i18n"
import { classifyApprovalActionError } from "@/lib/approvals/approval-api-parsers"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import { useAuth } from "@/lib/auth"

export type ApprovalCommand = { documentRefId: string; comment?: string } & (
  | { kind: "comment" | "withdraw" }
  | { kind: "decision"; action: string; reviewRefId: string | null; actionInput?: unknown }
)

export async function submitCommand(command: ApprovalCommand) {
  const path = { documentRefId: command.documentRefId }
  const comment = command.comment?.trim() || undefined
  if (command.kind === "decision") {
    const { action, reviewRefId, actionInput } = command
    const response = await submitApprovalAction({
      path,
      body: { action, reviewRefId, comment, actionInput },
    }).unwrap()
    return response.applied === true
  }
  if (command.kind === "withdraw") {
    return (await withdrawApprovalDocument({ path, body: { reason: comment } }).unwrap()) === true
  }
  if (!comment) return false
  await addApprovalComment({ path, body: { comment } }).unwrap()
  return true
}

export function useApprovalMutation() {
  const client = useQueryClient()
  const { scope } = useApprovalScope()
  const { signIn } = useAuth()
  return useMutation({
    retry: false,
    mutationFn: submitCommand,
    onSettled: () => client.invalidateQueries({ queryKey: approvalQueryKeys.scope(scope) }),
    onSuccess: (applied, command) => {
      if (!applied) {
        toast.add({ type: "warning", title: i18n.t("workflows.text.action_not_applied") })
        return
      }
      toast.add({ type: "success", title: i18n.t("review.done." + command.kind) })
    },
    onError: (error) => {
      const info = classifyApprovalActionError(error, "workflows.text.submit_decision_error")
      if (info.kind === "unauthorized") void signIn()
      toast.add({ type: "error", title: i18n.t("review.failed"), description: info.message })
    },
  })
}

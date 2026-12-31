import { formatApprovalTimestamp } from "@/lib/approvals/approval-snapshot-parsers"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import type { AvailableApprovalActionsDto } from "@/api/generated/types/AvailableApprovalActionsDto"
import type { ApprovalDocumentDetailDto } from "@/api/generated/types/ApprovalDocumentDetailDto"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useApprovalMutation, type ApprovalCommand } from "@/hooks/use-approval-mutations"
import {
  formatActionDisplayLabel,
  inferActionButtonVariant,
  normalizeEligibleActions,
} from "@/lib/approvals/approval-api-parsers"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"
import { ApprovalActionConfirmModal } from "./approval-action-confirm-modal"

interface Choice extends EligibleApprovalAction {
  kind: ApprovalCommand["kind"]
}

function useChoices(data: AvailableApprovalActionsDto, reviewRefId?: string) {
  const { t } = useTranslation()
  const matches = !reviewRefId || reviewRefId === data.reviewRefId
  const choices: Choice[] = []
  if (matches && data.canAct) {
    for (const action of normalizeEligibleActions(data.actions))
      choices.push({ ...action, key: "decision/" + action.key, kind: "decision" })
  }
  if (data.canComment && matches)
    choices.push({
      key: "comment",
      action: "comment",
      isCustom: false,
      kind: "comment",
      rawMetadata: null,
      uiMeta: {
        label: t("review.comment"),
        confirmTitle: t("review.comment"),
        confirmMessage: t("review.commentHint"),
        allowComment: true,
        requireComment: true,
        variant: "outline",
      },
    })
  if (data.canWithdraw)
    choices.push({
      key: "withdraw",
      action: "withdraw",
      isCustom: false,
      kind: "withdraw",
      rawMetadata: null,
      uiMeta: {
        label: t("review.withdraw"),
        confirmTitle: t("review.withdraw"),
        confirmMessage: t("review.withdrawHint"),
        commentLabel: t("review.reason"),
        allowComment: true,
        requireComment: false,
        variant: "destructive",
      },
    })
  return { choices, matches }
}

interface Props {
  doc: ApprovalDocumentDetailDto
  data: AvailableApprovalActionsDto
  reviewRefId?: string
  refreshing: boolean
}

function Deadline({ data, doc }: Pick<Props, "data" | "doc">) {
  const { t } = useTranslation()
  const stage = doc.stages?.find((item) => item.stageRefId === data.stageRefId)
  const review = stage?.reviews.find((item) => item.reviewRefId === data.reviewRefId)
  const due = review?.dueAtUtc ?? stage?.dueAtUtc
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!due || !data.canAct || Date.parse(due) <= now || Number.isNaN(Date.parse(due))) return
    const id = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(Date.parse(due) - Date.now() + 1, 86400000)
    )
    return () => window.clearTimeout(id)
  }, [due, now, data.canAct])
  if (!due || !data.canAct) return null
  const late = Date.parse(due) <= now
  return (
    <p className={late ? "text-sm font-medium text-destructive" : "text-sm font-medium"}>
      {t(late ? "review.overdue" : "review.due")} ·{" "}
      <time dateTime={due}>{formatApprovalTimestamp(due)}</time>
    </p>
  )
}
export function ApprovalDetailActionsBar({ doc, data, reviewRefId, refreshing }: Props) {
  const { t } = useTranslation()
  const { choices, matches } = useChoices(data, reviewRefId)
  const mutation = useApprovalMutation()
  const [selected, setSelected] = useState<string>()
  const choice = choices.find((item) => item.key === selected)
  if (data.documentRefId !== doc.documentRefId) return null
  const confirm = (comment?: string, actionInput?: unknown) => {
    if (!choice || refreshing || mutation.isPending) return
    const base = { documentRefId: doc.documentRefId, comment }
    const command: ApprovalCommand =
      choice.kind === "decision"
        ? {
            ...base,
            kind: "decision",
            action: choice.action,
            reviewRefId: data.reviewRefId,
            actionInput,
          }
        : { ...base, kind: choice.kind }
    mutation.mutate(command, {
      onSuccess: (applied) => {
        if (applied) setSelected(undefined)
      },
    })
  }
  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle className="text-base">
          {t(data.canAct && matches ? "review.yourDecision" : "review.actions")}
        </CardTitle>
        {matches && <Deadline data={data} doc={doc} />}
        <CardDescription className="whitespace-pre-wrap">
          {matches ? data.instructions : t("review.changed")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        {!choices.length && <CardDescription>{t("review.noActions")}</CardDescription>}
        {choices.map((item) => (
          <Button
            key={item.key}
            className={
              item.kind === "decision"
                ? "h-auto min-h-11 flex-1 basis-24 whitespace-normal py-2"
                : "h-auto min-h-10 w-full whitespace-normal py-2"
            }
            variant={inferActionButtonVariant(item)}
            disabled={refreshing || mutation.isPending}
            onClick={() => setSelected(item.key)}
          >
            {formatActionDisplayLabel(item)}
          </Button>
        ))}
        {choice && (
          <ApprovalActionConfirmModal
            key={choice.key}
            open
            action={choice}
            documentTitle={doc.title || doc.documentType}
            documentReference={doc.documentNo}
            isSubmitting={mutation.isPending || refreshing}
            onOpenChange={(open) => {
              if (!open) setSelected(undefined)
            }}
            onConfirm={confirm}
          />
        )}
      </CardContent>
    </Card>
  )
}

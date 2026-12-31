import { approvalListTitles, type ApprovalListId } from "@/lib/approvals/approval-types"
import { ItemActions } from "@/components/ui/item"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Spinner } from "@/components/ui/spinner"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import type { ApprovalDocumentDetailDto } from "@/api/generated/types/ApprovalDocumentDetailDto"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { useApprovalDocument, useLatestApproval } from "@/hooks/use-approval-queries"
import { useApprovalMutation, type ApprovalCommand } from "@/hooks/use-approval-mutations"
import { formatApprovalTimestamp as date } from "@/lib/approvals/approval-snapshot-parsers"
import { ApprovalDocumentData } from "./approval-document-snapshot-card"
import { ApprovalErrorState, ApprovalListSkeleton } from "./approval-list-states"
import { ApprovalDetailActionsBar } from "./approval-detail-actions-bar"
import { ApprovalActivity } from "./approval-activity"
import { ReviewStages, ReviewedTask, Summary } from "./approval-task-detail-sections"
import { DocumentStatus } from "./approval-row"

interface Props {
  documentRefId: string
  fromList?: ApprovalListId
  reviewRefId?: string
}

type HistoryProps = { doc: ApprovalDocumentDetailDto; fromList: Props["fromList"] }
function Attempts({ doc, fromList }: HistoryProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { source, documentType, documentNo } = doc
  const latest = useLatestApproval({ source, documentType, documentNo })
  const open = (taskId: string) =>
    void navigate({
      to: "/approvals/tasks/$taskId",
      params: { taskId },
      search: { from: fromList },
    })
  const checkLatest = async () => {
    const response = await latest.refetch()
    if (response.isSuccess && response.data.documentRefId !== doc.documentRefId)
      open(response.data.documentRefId)
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("review.history")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {doc.attempts.map((item) => (
          <Button
            variant="outline"
            key={item.documentRefId}
            className="h-auto justify-between gap-2 py-2 text-left whitespace-normal"
            disabled={item.documentRefId === doc.documentRefId}
            onClick={() => open(item.documentRefId)}
          >
            <span>
              {t("review.attempt")} {item.attemptNo}
              <span className="block text-xs font-normal">{date(item.submittedAtUtc)}</span>
            </span>
            <DocumentStatus status={item.status} />
          </Button>
        ))}
        <Button variant="secondary" onClick={() => void checkLatest()} disabled={latest.isFetching}>
          {t("review.latest")}
        </Button>
        {latest.isError && <p role="alert">{t("review.failed")}</p>}
        {latest.isSuccess && latest.data.documentRefId === doc.documentRefId && (
          <p className="text-xs text-muted-foreground">{t("review.current")}</p>
        )}
      </CardContent>
    </Card>
  )
}

function useTaskSubmission(refreshing: boolean) {
  const navigate = useNavigate()
  const mutation = useApprovalMutation()
  function submit(command: ApprovalCommand, onApplied: () => void) {
    mutation.mutate(command, {
      onSuccess: (applied) => {
        if (!applied) return
        onApplied()
        if (command.kind !== "decision") return
        void navigate({
          to: "/approvals/tasks/$taskId",
          params: { taskId: command.documentRefId },
          search: { from: "reviewed", assignmentId: command.reviewRefId ?? undefined },
          replace: true,
        })
      },
    })
  }

  return { submit, busy: refreshing || mutation.isPending }
}

export function ApprovalTaskDetailPage({ documentRefId, reviewRefId, fromList }: Props) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const history = fromList === "reviewed"
  const { detail, actions, logs } = useApprovalDocument(documentRefId, !history)
  const { submit, busy } = useTaskSubmission(actions.isFetching)

  const origin = fromList ?? "inbox"
  const destination = t(approvalListTitles[origin])
  const backLabel = t("review.backTo", { destination })
  return (
    <div className="@container mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4 p-4 wrap-anywhere sm:p-6">
      <ItemActions className="flex-wrap justify-between">
        <Button
          variant="outline"
          className="max-md:h-10"
          aria-label={backLabel}
          onClick={() => void navigate({ to: `/approvals/${origin}` as const })}
        >
          <span aria-hidden="true">←</span>
          <span className="@sm:hidden">{t("review.back")}</span>
          <span className="hidden @sm:inline">{backLabel}</span>
        </Button>
        <Button
          variant="outline"
          className="max-md:h-10"
          disabled={detail.isFetching}
          onClick={() => {
            void detail.refetch()
            if (!history) void actions.refetch()
            void logs.refetch()
          }}
        >
          {detail.isFetching && <Spinner />}
          {t("approvals.refresh")}
        </Button>
      </ItemActions>
      {detail.isPending && <ApprovalListSkeleton />}
      {detail.isError && (
        <ApprovalErrorState error={detail.error} onRetry={() => void detail.refetch()} />
      )}
      {detail.isSuccess && (
        <>
          <Summary doc={detail.data} />
          <div className="grid min-w-0 grid-cols-1 items-start gap-5 @4xl:has-[aside:not(:empty)]:grid-cols-[minmax(0,1fr)_19rem]">
            <aside className="empty:hidden grid min-w-0 grid-cols-1 gap-4 @4xl:sticky @4xl:top-4 @4xl:col-start-2 @4xl:row-start-1">
              {history ? (
                <ReviewedTask stages={detail.data.stages} reviewRefId={reviewRefId} />
              ) : (
                <>
                  {actions.isPending && <ApprovalListSkeleton rows={1} />}
                  {actions.isError && (
                    <ApprovalErrorState
                      error={actions.error}
                      onRetry={() => void actions.refetch()}
                    />
                  )}
                  {actions.isSuccess && (
                    <ApprovalDetailActionsBar
                      key={actions.data.reviewRefId}
                      doc={detail.data}
                      reviewRefId={reviewRefId}
                      data={actions.data}
                      refreshing={busy}
                      onSubmit={submit}
                    />
                  )}
                </>
              )}
            </aside>
            <div className="grid min-w-0 grid-cols-1 gap-5 @4xl:col-start-1 @4xl:row-start-1">
              <ApprovalDocumentData
                payload={detail.data.payload}
                result={detail.data.resultPayload}
              />
              <section className="grid min-w-0 gap-3" aria-labelledby="review-stages">
                <h2 id="review-stages" className="text-lg font-semibold">
                  {t("review.stages")}
                </h2>
                <ReviewStages stages={detail.data.stages} />
              </section>
              <ReviewHistory doc={detail.data} logs={logs} fromList={fromList} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
function ReviewHistory({
  doc,
  logs,
  fromList,
}: HistoryProps & { logs: ReturnType<typeof useApprovalDocument>["logs"] }) {
  const { t } = useTranslation()
  return (
    <Tabs defaultValue="activity" className="min-w-0 gap-3">
      <TabsList
        variant="line"
        aria-label={t("review.history")}
        className="w-full border-b group-data-horizontal/tabs:h-11"
      >
        {["activity", "attempts"].map((key) => (
          <TabsTrigger className="text-xs sm:text-sm" key={key} value={key}>
            {t("review." + key)}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value="activity">
        {logs.isPending && <ApprovalListSkeleton rows={2} />}
        {logs.isError && (
          <ApprovalErrorState error={logs.error} onRetry={() => void logs.refetch()} />
        )}
        {logs.isSuccess && <ApprovalActivity logs={logs.data} stages={doc.stages} />}
      </TabsContent>
      <TabsContent value="attempts">
        <Attempts doc={doc} fromList={fromList} />
      </TabsContent>
    </Tabs>
  )
}

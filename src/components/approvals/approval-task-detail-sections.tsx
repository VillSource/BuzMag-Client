import type { ApprovalDocumentDetailDto } from "@/api/generated/types/ApprovalDocumentDetailDto"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { DocumentStatus } from "./approval-row"
import { useTranslation } from "react-i18next"
import type { ApprovalStageDetailDto } from "@/api/generated/types/ApprovalStageDetailDto"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  ItemActions,
  ItemGroup,
  Item,
  ItemContent,
  ItemTitle,
  ItemHeader,
  ItemDescription,
} from "@/components/ui/item"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import {
  formatApprovalTimestamp as date,
  isSafeInternalSourceUrl,
} from "@/lib/approvals/approval-snapshot-parsers"
import { separateActionWords } from "@/lib/approvals/approval-api-parsers"

function NoHistory({ label }: { label: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{label}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  )
}
function Reviewers({ stage }: { stage: ApprovalStageDetailDto }) {
  const { t } = useTranslation()
  return (
    <ItemGroup>
      {stage.reviews.map((review) => (
        <Item variant="muted" size="sm" role="listitem" key={review.reviewRefId}>
          <ItemContent className="min-w-0">
            <ItemHeader className="flex-wrap">
              <ItemTitle className="line-clamp-none">
                {review.reviewerName || review.reviewerUserId}
              </ItemTitle>
              <Badge variant="outline" className="max-w-full whitespace-normal">
                {review.decision || t("review." + review.status)}
              </Badge>
            </ItemHeader>
            <ItemDescription className="line-clamp-none">
              {review.resolvedByRule} · {date(review.reviewedAtUtc ?? review.assignedAtUtc)}
            </ItemDescription>
            {review.dueAtUtc && !review.reviewedAtUtc && (
              <ItemDescription>
                {t("review.due")} {date(review.dueAtUtc)}
              </ItemDescription>
            )}
            {review.comment && <p className="whitespace-pre-wrap">{review.comment}</p>}
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}

export function ReviewStages({ stages }: { stages: ApprovalStageDetailDto[] }) {
  const { t } = useTranslation()
  if (!stages.length) return <NoHistory label={t("review.noStages")} />
  return (
    <ItemGroup>
      {stages
        .toSorted((a, b) => Number(a.stageOrder) - Number(b.stageOrder))
        .map((stage) => (
          <Card role="listitem" key={stage.stageRefId}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <h3>
                  {stage.stageOrder}. {stage.stageName}
                </h3>
                <Badge variant="secondary" className="max-w-full whitespace-normal">
                  {stage.outcome || t("review." + stage.status)}
                </Badge>
              </CardTitle>
              <CardDescription>
                {separateActionWords(stage.mode)} · {t("review.required")} {stage.requiredCount}
                {stage.dueAtUtc && " · " + t("review.due") + " " + date(stage.dueAtUtc)}
              </CardDescription>
              {stage.instructions && <p className="whitespace-pre-wrap">{stage.instructions}</p>}
            </CardHeader>
            {stage.reviews.length > 0 && (
              <CardContent>
                <Reviewers stage={stage} />
              </CardContent>
            )}
          </Card>
        ))}
    </ItemGroup>
  )
}

export function ReviewedTask({
  stages,
  reviewRefId,
}: {
  stages: ApprovalStageDetailDto[]
  reviewRefId?: string
}) {
  const { t } = useTranslation()
  const stage = stages.find((item) =>
    item.reviews.some((review) => review.reviewRefId === reviewRefId)
  )
  const review = stage?.reviews.find(
    (item) => item.reviewRefId === reviewRefId && item.status === "Reviewed"
  )
  if (!stage || !review) return null
  return (
    <Card>
      <CardHeader>
        <CardDescription>
          {t("review.reviewRecord")} · {stage.stageName}
        </CardDescription>
        <CardTitle className="text-lg">{review.decision?.trim() || t("review.Reviewed")}</CardTitle>
        <CardDescription>
          {[review.reviewerName, date(review.reviewedAtUtc)].filter(Boolean).join(" · ")}
        </CardDescription>
      </CardHeader>
      {review.comment?.trim() && (
        <CardContent className="text-sm whitespace-pre-wrap">{review.comment}</CardContent>
      )}
    </Card>
  )
}

export function Summary({ doc }: { doc: ApprovalDocumentDetailDto }) {
  const { t } = useTranslation()
  const fields = [
    ["for", doc.anchorName || doc.anchorPersonRefId],
    ["by", doc.isOnBehalf && (doc.initiatorName || doc.initiatorUserId)],
    ["Submitted", date(doc.submittedAtUtc)],
    ["Completed", doc.completedAtUtc && date(doc.completedAtUtc)],
    ["stage", doc.currentStageName],
    ["outcome", doc.finalOutcome],
  ]
  return (
    <Card>
      <CardHeader>
        <ItemActions className="flex-wrap">
          <DocumentStatus status={doc.status} />
          {doc.businessStatus && (
            <Badge variant="outline" className="max-w-full whitespace-normal">
              {doc.businessStatus}
            </Badge>
          )}
          {doc.isOnBehalf && <Badge variant="secondary">{t("review.onBehalf")}</Badge>}
          <CardDescription>
            {[doc.source, doc.documentType, doc.title && doc.documentNo]
              .filter(Boolean)
              .join(" · ")}
          </CardDescription>
        </ItemActions>
        <ItemActions className="flex-wrap justify-between">
          <CardTitle className="text-xl sm:text-2xl">
            <h1>{doc.title || doc.documentNo}</h1>
          </CardTitle>
          {isSafeInternalSourceUrl(doc.sourceUrl) && (
            <Button
              className="max-md:h-10"
              variant="outline"
              nativeButton={false}
              render={<a href={doc.sourceUrl} />}
            >
              {t("review.openSource")}
            </Button>
          )}
        </ItemActions>
      </CardHeader>
      <Separator />
      <CardContent>
        <dl className="grid grid-cols-2 gap-3 @2xl:flex @2xl:flex-wrap @2xl:gap-x-10">
          {fields.map(
            ([label, value]) =>
              value && (
                <div key={String(label)}>
                  <dt className="text-xs text-muted-foreground">{t("review." + label)}</dt>
                  <dd className="mt-1 text-sm font-medium">{value}</dd>
                </div>
              )
          )}
        </dl>
      </CardContent>
    </Card>
  )
}

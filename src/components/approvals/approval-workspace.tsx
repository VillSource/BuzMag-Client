import { Table, TableHeader, TableHead, TableRow, TableBody } from "@/components/ui/table"
import { Field, FieldLabel } from "@/components/ui/field"
import { ButtonGroup } from "@/components/ui/button-group"
import { useApprovalFilters } from "@/hooks/use-approval-filters"
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible"
import { Spinner } from "@/components/ui/spinner"
import { Badge } from "@/components/ui/badge"
import { useTranslation } from "react-i18next"
import { useNavigate } from "@tanstack/react-router"
import {
  approvalDocumentStatus,
  approvalListIds,
  approvalListTitles,
} from "@/lib/approvals/approval-types"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useApprovals, useApprovalCounts } from "@/hooks/use-approval-queries"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import type { ApprovalFilters, ApprovalRow } from "@/lib/approvals/approval-types"
import {
  NoRows,
  ApprovalErrorState,
  ApprovalListSkeleton,
  ApprovalPaginationBar,
} from "./approval-list-states"
import { ApprovalRowContent } from "./approval-row"

type Change = (update: Partial<ApprovalFilters>) => void

function DocumentFilters({ filters, change }: { filters: ApprovalFilters; change: Change }) {
  const { t } = useTranslation()
  return (
    <>
      {filters.view === "mine" && (
        <NativeSelect
          className="max-w-full [&_select]:max-md:h-10"
          aria-label={t("review.scope")}
          value={filters.scope}
          onChange={(e) => change({ scope: e.target.value as ApprovalFilters["scope"] })}
        >
          {["All", "Self", "OnBehalfOfOthers"].map((key) => (
            <NativeSelectOption key={key} value={key}>
              {t("review." + key)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      <NativeSelect
        className="max-w-full [&_select]:max-md:h-10"
        aria-label={t("review.status")}
        value={filters.status ?? ""}
        onChange={(e) =>
          change({ status: (e.target.value as ApprovalFilters["status"]) || undefined })
        }
      >
        <NativeSelectOption value="">{t("review.allStatuses")}</NativeSelectOption>
        {Object.values(approvalDocumentStatus).map((status) => (
          <NativeSelectOption key={status} value={status}>
            {t("review." + status)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </>
  )
}

function ApprovalTableHeader({ view }: { view: ApprovalFilters["view"] }) {
  const { t } = useTranslation()
  const history = view === "history"
  const timeLabel = view === "inbox" ? "review.deadline" : "review.Submitted"
  return (
    <TableHeader className="hidden @3xl:table-header-group">
      <TableRow>
        <TableHead className={history ? "w-[31%] pl-4" : "w-[35%] pl-4"}>
          {t("review.document")}
        </TableHead>
        <TableHead className="w-1/4">{t(view === "forMe" ? "review.by" : "review.for")}</TableHead>
        <TableHead className="w-[16%] whitespace-normal">
          {t(history ? "review.documentStatus" : "review.status")}
        </TableHead>
        <TableHead className="pr-4 text-right whitespace-normal">
          {t(history ? "review.yourDecision" : timeLabel)}
        </TableHead>
      </TableRow>
    </TableHeader>
  )
}

function Results({
  filters,
  change,
  query,
  active,
}: {
  active: boolean
  query: ReturnType<typeof useApprovals>
  filters: ApprovalFilters
  change: Change
}) {
  const navigate = useNavigate()

  const { page, size } = filters
  if (query.isPending) return <ApprovalListSkeleton />
  if (query.isError)
    return <ApprovalErrorState error={query.error} onRetry={() => void query.refetch()} />
  const rows: ApprovalRow[] = query.data.items ?? []
  const total = Number(query.data.totalCount ?? rows.length)
  const pages = Number(query.data.totalPages ?? Math.ceil(total / size))
  const open = (row: ApprovalRow) =>
    void navigate({
      to: "/approvals/tasks/$taskId",
      params: { taskId: row.documentRefId },
      search: {
        from: approvalListIds[filters.view],
        assignmentId: "reviewRefId" in row ? row.reviewRefId : undefined,
      },
    })
  if (!rows.length) return <NoRows {...{ filters, active, change }} />
  return (
    <>
      <Card className="gap-0 divide-y overflow-hidden py-0" aria-busy={query.isFetching}>
        <Table className="block table-fixed @3xl:table">
          <ApprovalTableHeader view={filters.view} />
          <TableBody className="block @3xl:table-row-group">
            {rows.map((row) => (
              <ApprovalRowContent
                key={"reviewRefId" in row ? row.reviewRefId : row.documentRefId}
                showSubmitter={filters.view === "forMe"}
                row={row}
                onOpen={() => open(row)}
              />
            ))}
          </TableBody>
        </Table>
      </Card>
      <ApprovalPaginationBar
        pageNumber={page}
        pageSize={size}
        totalCount={total}
        totalPages={pages}
        hasPrevious={query.data.hasPrevious ?? page > 1}
        hasNext={query.data.hasNext ?? page < pages}
        isLoading={query.isFetching}
        onPageChange={(next) => change({ page: next })}
        onPageSizeChange={(next) => change({ size: next })}
      />
    </>
  )
}

export function ApprovalWorkspace({ view }: { view: ApprovalFilters["view"] }) {
  const inbox = view === "inbox"
  const { t } = useTranslation()
  const { filters, change, reset, active, extra, expanded, setExpanded } = useApprovalFilters(view)
  const counts = useApprovalCounts(inbox)
  const current = useDebouncedValue(filters, 200)
  const query = useApprovals(current)
  return (
    <div className="@container mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {t(approvalListTitles[approvalListIds[view]])}
        </h1>
        <Button
          size="sm"
          className="max-md:h-10"
          disabled={query.isFetching}
          variant="outline"
          onClick={() => {
            void query.refetch()
            if (inbox) void counts.refetch()
          }}
        >
          {query.isFetching && <Spinner />}
          {t("approvals.refresh")}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {inbox ? (
          <ButtonGroup>
            {[false, true].map((overdue) => (
              <Button
                key={String(overdue)}
                aria-pressed={filters.overdue === overdue}
                variant={filters.overdue === overdue ? "default" : "outline"}
                className="h-10"
                onClick={() => change({ overdue })}
              >
                {t(overdue ? "review.overdue" : "review.pending")}{" "}
                {counts.data && (
                  <Badge
                    variant={
                      overdue && Number(counts.data.overdueCount) > 0 ? "destructive" : "secondary"
                    }
                  >
                    {overdue ? counts.data.overdueCount : counts.data.totalPending}
                  </Badge>
                )}
              </Button>
            ))}
          </ButtonGroup>
        ) : (
          <DocumentFilters filters={filters} change={change} />
        )}
      </div>
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="search"
            className="h-10 min-w-36 flex-1"
            placeholder={t("review.keyword")}
            aria-label={t("review.keyword")}
            value={filters.keyword}
            onChange={(e) => change({ keyword: e.target.value })}
          />
          <CollapsibleTrigger render={<Button variant="outline" className="h-10" />}>
            {t("review.filters")} {extra > 0 && <Badge variant="secondary">{extra}</Badge>}
          </CollapsibleTrigger>
          {active && (
            <Button variant="ghost" className="h-10" onClick={reset}>
              {t("review.reset")}
            </Button>
          )}
        </div>
        <CollapsibleContent className="grid grid-cols-2 gap-2 pt-3">
          {(["source", "documentType"] as const).map((key) => (
            <Field key={key} className="min-w-0">
              <FieldLabel htmlFor={"approval-" + key}>{t("review." + key)}</FieldLabel>
              <Input
                id={"approval-" + key}
                type="search"
                className="mt-1 h-10"
                value={filters[key]}
                onChange={(e) => change({ [key]: e.target.value })}
              />
            </Field>
          ))}
        </CollapsibleContent>
      </Collapsible>
      <Results active={active} query={query} filters={current} change={change} />
    </div>
  )
}

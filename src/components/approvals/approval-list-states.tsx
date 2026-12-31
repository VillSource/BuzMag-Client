import type { ApprovalFilters } from "@/lib/approvals/approval-types"
import { Item, ItemContent, ItemGroup } from "@/components/ui/item"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { classifyApprovalActionError } from "@/lib/approvals/approval-api-parsers"
import { useAuth } from "@/lib/auth"

const PAGE_SIZE_OPTIONS = [
  { value: "10", label: "10 / page" },
  { value: "20", label: "20 / page" },
  { value: "50", label: "50 / page" },
] as const

export function ApprovalListSkeleton({ rows = 6 }: Readonly<{ rows?: number }>) {
  return (
    <ItemGroup className="min-w-0 gap-2">
      {Array.from({ length: rows }, (_, idx) => (
        <Item key={idx} role="listitem" variant="outline" className="min-w-0 flex-nowrap">
          <ItemContent className="min-w-0">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-3 w-40 max-w-full" />
          </ItemContent>
          <Skeleton className="h-5 w-20 shrink-0" />
        </Item>
      ))}
    </ItemGroup>
  )
}

export function ApprovalEmptyState({
  title,
  description,
}: Readonly<{
  title: string
  description?: string
}>) {
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  )
}

function getApprovalErrorTitle(kind: string): string {
  if (kind === "forbidden") {
    return "workflows.text.missing_permission"
  }
  if (kind === "unauthorized") {
    return "workflows.text.sign_in_required"
  }
  return "workflows.text.could_not_load_tasks"
}

export function ApprovalErrorState({
  error,
  onRetry,
}: Readonly<{
  error: unknown
  onRetry: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { signIn } = useAuth()
  const classified = classifyApprovalActionError(
    error,
    workflowT("workflows.text.unable_load_tasks")
  )
  const isUnauthorized = classified.kind === "unauthorized"

  return (
    <Alert variant="destructive">
      <AlertTitle>{workflowT(getApprovalErrorTitle(classified.kind))}</AlertTitle>
      <AlertDescription>
        {classified.message}
        {isUnauthorized ? (
          <Button size="sm" onClick={() => void signIn()}>
            {workflowT("workflows.text.sign_in_again", { defaultValue: "Sign in again" })}
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={onRetry}>
            {workflowT("workflows.text.try_again", { defaultValue: "Try again" })}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

export interface ApprovalPaginationBarProps {
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPrevious: boolean
  hasNext: boolean
  isLoading?: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

export function ApprovalPaginationBar({
  pageNumber,
  pageSize,
  totalCount,
  totalPages,
  hasPrevious,
  hasNext,
  isLoading,
  onPageChange,
  onPageSizeChange,
}: Readonly<ApprovalPaginationBarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (totalCount === 0) {
    return null
  }
  const safeTotalPages = Math.max(1, totalPages)

  return (
    <Pagination className="flex-wrap justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
      <span>
        {workflowT("workflows.text.pagination", {
          page: pageNumber,
          totalPages: safeTotalPages,
          count: totalCount,
        })}
      </span>

      <PaginationContent className="flex-wrap gap-2 max-md:[&_button]:h-10 max-md:[&_select]:h-10">
        <PaginationItem>
          <NativeSelect
            aria-label={workflowT("workflows.text.rows_per_page")}
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            {PAGE_SIZE_OPTIONS.map(({ value }) => (
              <NativeSelectOption key={value} value={value}>
                {workflowT("workflows.text.per_page", { count: Number(value) })}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasPrevious || isLoading}
            onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
          >
            {workflowT("workflows.text.prev", { defaultValue: "Prev" })}
          </Button>
        </PaginationItem>
        <PaginationItem>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasNext || isLoading}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            {workflowT("workflows.text.next", { defaultValue: "Next" })}
          </Button>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
function emptyKey(filters: ApprovalFilters) {
  if (filters.view === "history") return "review.noReviews"
  return filters.view === "inbox" ? "approvals.awaitingEmptyTitle" : "review.noSubmissions"
}
export function NoRows({
  filters,
  active,
  change,
}: {
  filters: ApprovalFilters
  active: boolean
  change: (update: Partial<ApprovalFilters>) => void
}) {
  const { t } = useWorkflowTranslation()
  const { page } = filters
  return (
    <>
      <ApprovalEmptyState
        title={t(active ? "review.empty" : emptyKey(filters))}
        description={active ? t("review.emptyHint") : undefined}
      />
      {page > 1 && (
        <Button variant="outline" onClick={() => change({ page: 1 })}>
          {t("review.first")}
        </Button>
      )}
    </>
  )
}

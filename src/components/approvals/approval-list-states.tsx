import {
  AlertCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  InboxIcon,
  LockIcon,
  RefreshCwIcon,
} from "lucide-react"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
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
    <div className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, idx) => (
        <div
          key={`approval-skeleton-${idx}`}
          className="flex items-center justify-between gap-4 rounded-lg border bg-card p-3.5"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-3 w-40 max-w-full" />
          </div>
          <Skeleton className="h-5 w-20 shrink-0" />
        </div>
      ))}
    </div>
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
    <div className="rounded-lg border border-dashed py-10">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <InboxIcon />
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          {description && <EmptyDescription>{description}</EmptyDescription>}
        </EmptyHeader>
      </Empty>
    </div>
  )
}

function getApprovalErrorTitle(kind: string): string {
  if (kind === "forbidden") {
    return "Missing permission"
  }
  if (kind === "unauthorized") {
    return "Sign in required"
  }
  return "Could not load tasks"
}

export function ApprovalErrorState({
  error,
  onRetry,
}: Readonly<{
  error: unknown
  onRetry: () => void
}>) {
  const { signIn } = useAuth()
  const classified = classifyApprovalActionError(error, "Unable to load approval tasks.")
  const isForbidden = classified.kind === "forbidden"
  const isUnauthorized = classified.kind === "unauthorized"

  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 py-8">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">{isForbidden ? <LockIcon /> : <AlertCircleIcon />}</EmptyMedia>
          <EmptyTitle>{getApprovalErrorTitle(classified.kind)}</EmptyTitle>
          <EmptyDescription>{classified.message}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {isUnauthorized ? (
            <Button size="sm" onClick={() => void signIn()}>
              Sign in again
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RefreshCwIcon />
              Try again
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </div>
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
  if (totalCount === 0) {
    return null
  }
  const safeTotalPages = Math.max(1, totalPages)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-xs text-muted-foreground">
      <span>
        Page <strong className="text-foreground">{pageNumber}</strong> of{" "}
        <strong className="text-foreground">{safeTotalPages}</strong> ({totalCount.toLocaleString()}{" "}
        total)
      </span>

      <div className="flex items-center gap-2">
        <LabeledSelect
          value={String(pageSize)}
          options={PAGE_SIZE_OPTIONS}
          onValueChange={(val) => {
            const parsed = Number(val)
            if (Number.isFinite(parsed) && parsed > 0) {
              onPageSizeChange(parsed)
            }
          }}
          triggerClassName="h-8 w-28 text-xs"
          ariaLabel="Rows per page"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!hasPrevious || isLoading}
          onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
        >
          <ChevronLeftIcon />
          Prev
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!hasNext || isLoading}
          onClick={() => onPageChange(pageNumber + 1)}
        >
          Next
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  )
}

import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { AlertCircleIcon, ChevronLeftIcon, ChevronRightIcon, RefreshCwIcon } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
export {
  WorkflowCanvasSkeleton,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-skeletons"

export function WorkflowPageHeader({
  title,
  description,
  actions,
}: Readonly<{
  title: string
  description: string
  actions?: React.ReactNode
}>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-background px-4 py-3.5 md:px-6">
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold tracking-tight">{title}</h1>
        <p className="truncate text-xs text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function WorkflowErrorState({
  title,
  description,
  onRetry,
}: Readonly<{
  title?: string
  description?: string
  onRetry?: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircleIcon className="size-5 text-destructive" />
          </EmptyMedia>
          <EmptyTitle>{title ?? workflowT("workflowsUi.shared.error.defaultTitle")}</EmptyTitle>
          <EmptyDescription>
            {description ?? workflowT("workflowsUi.shared.error.defaultDescription")}
          </EmptyDescription>
        </EmptyHeader>
        {onRetry && (
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RefreshCwIcon className="size-3.5" />
              {workflowT("workflows.text.retry", { defaultValue: "Retry" })}
            </Button>
          </EmptyContent>
        )}
      </Empty>
    </div>
  )
}

export function WorkflowPaginationBar({
  page,
  pageSize,
  totalCount,
  onPageChange,
}: Readonly<{
  page: number
  pageSize: number
  totalCount: number
  onPageChange: (nextPage: number) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endItem = Math.min(totalCount, page * pageSize)

  return (
    <div className="flex items-center justify-between gap-3 border-t bg-background px-4 py-2.5 text-xs text-muted-foreground md:px-6">
      <span>
        {workflowT("workflows.text.showing", { defaultValue: "Showing" })}{" "}
        <strong className="text-foreground">{startItem}</strong>
        {"–"}
        <strong className="text-foreground">{endItem}</strong>{" "}
        {_resumeT("workflows.text.resume_de04fa0e29", { defaultValue: "of" })}{" "}
        <strong className="text-foreground">{totalCount}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeftIcon className="size-3.5" />
          {workflowT("workflows.text.prev", { defaultValue: "Prev" })}
        </Button>
        <span className="px-2 font-medium text-foreground">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          {workflowT("workflows.text.next", { defaultValue: "Next" })}
          <ChevronRightIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

export function WorkflowConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  isPending,
  onConfirm,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  isPending?: boolean
  onConfirm: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">{title}</AlertDialogTitle>
          <AlertDialogDescription className="break-words">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
          </AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={isPending}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

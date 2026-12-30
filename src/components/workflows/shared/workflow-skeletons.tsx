import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { Skeleton } from "@/components/ui/skeleton"

export function WorkflowListSkeleton({ rows = 6 }: Readonly<{ rows?: number }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const rowKeys = Array.from({ length: rows }, (_, idx) => `wf-skel-${idx}`)
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={workflowT("workflows.text.loading_workflows", {
        defaultValue: "Loading workflows",
      })}
    >
      <div className="flex flex-col gap-2.5 p-4 md:hidden">
        {rowKeys.map((rowKey, idx) => (
          <div key={rowKey} className="flex flex-col gap-2 rounded-xl border bg-card p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className={idx % 2 === 0 ? "h-4 w-40" : "h-4 w-32"} />
                <Skeleton className="h-3 w-48 max-w-full" />
              </div>
              <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="size-7 rounded-md" />
            </div>
          </div>
        ))}
      </div>

      <div className="hidden flex-col md:flex">
        <div className="flex items-center gap-4 border-b px-4 py-2.5 md:px-6">
          <Skeleton className="h-4 w-[32%]" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="hidden h-4 w-24 lg:block" />
          <Skeleton className="ml-auto size-4" />
        </div>
        {rowKeys.map((rowKey, idx) => (
          <div
            key={rowKey}
            className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0 md:px-6"
          >
            <div className="flex w-[32%] min-w-0 flex-col gap-1.5">
              <Skeleton className={idx % 2 === 0 ? "h-4 w-3/4" : "h-4 w-2/3"} />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="hidden h-3.5 w-24 lg:block" />
            <Skeleton className="ml-auto size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

function CanvasNodeCardSkeleton() {
  return (
    <div className="flex w-52 flex-col gap-2 rounded-xl border bg-card p-3 shadow-xs">
      <div className="flex items-center gap-2">
        <Skeleton className="size-7 shrink-0 rounded-md" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-2.5 w-16" />
        </div>
      </div>
      <Skeleton className="h-2.5 w-32" />
    </div>
  )
}

export function WorkflowCanvasSkeleton({
  label,
}: Readonly<{
  label?: string
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label ?? workflowT("workflowsUi.shared.loadingWorkflow")}
      className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background"
    >
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-3 md:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Skeleton className="size-8 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-col gap-1">
            <Skeleton className="h-4 w-36 max-w-[45vw]" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Skeleton className="hidden h-8 w-20 rounded-md sm:block" />
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <div className="hidden w-64 shrink-0 flex-col gap-3 border-r p-3 lg:flex">
          <Skeleton className="h-8 w-full rounded-md" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-5 bg-muted/20 p-6">
          <CanvasNodeCardSkeleton />
          <Skeleton className="h-6 w-0.5 rounded-full" />
          <CanvasNodeCardSkeleton />
          <Skeleton className="h-6 w-0.5 rounded-full" />
          <CanvasNodeCardSkeleton />
        </div>

        <div className="hidden w-72 shrink-0 flex-col gap-4 border-l p-4 md:flex">
          <div className="flex items-center gap-2 border-b pb-3">
            <Skeleton className="h-7 w-20 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-16 w-full rounded-md" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        </div>
      </div>

      <div className="flex h-14 shrink-0 items-center justify-around border-t px-4 md:hidden">
        <Skeleton className="h-8 w-24 rounded-md" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>
    </div>
  )
}

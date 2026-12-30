import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { Skeleton } from "@/components/ui/skeleton"
import type { FilesViewMode } from "@/lib/files/file-view-helpers"

const GRID_SKELETON_KEYS = [
  "grid-1",
  "grid-2",
  "grid-3",
  "grid-4",
  "grid-5",
  "grid-6",
  "grid-7",
  "grid-8",
] as const

const LIST_SKELETON_KEYS = [
  "list-1",
  "list-2",
  "list-3",
  "list-4",
  "list-5",
  "list-6",
  "list-7",
] as const

function FilesSidebarSkeleton() {
  return (
    <div className="hidden w-64 shrink-0 flex-col border-r bg-background md:flex">
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-2">
        <div className="flex flex-col gap-1">
          <Skeleton className="mx-2 mb-1 h-3 w-16" />
          {["res-1", "res-2", "res-3", "res-4"].map((key) => (
            <div key={key} className="flex items-center gap-2.5 rounded-lg p-2">
              <Skeleton className="size-8 shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1 border-t pt-3">
          <Skeleton className="mx-2 mb-1 h-3 w-12" />
          {["view-1", "view-2", "view-3"].map((key) => (
            <div key={key} className="flex items-center gap-2.5 rounded-lg p-2">
              <Skeleton className="size-8 shrink-0 rounded-md" />
              <Skeleton className="h-3.5 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="shrink-0 border-t bg-muted/20 p-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3.5 w-12" />
        </div>
        <Skeleton className="mt-2 h-3 w-36" />
      </div>
    </div>
  )
}

function FilesGridCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
      <div className="flex items-center gap-2">
        <Skeleton className="size-6 shrink-0 rounded-md" />
        <Skeleton className="h-4 min-w-0 flex-1" />
        <Skeleton className="size-6 shrink-0 rounded-md" />
      </div>
      <Skeleton className="aspect-[4/3] w-full rounded-lg" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-3.5 w-24" />
      </div>
    </div>
  )
}

function FilesMobileCardSkeleton() {
  return (
    <div className="flex items-start gap-3 rounded-xl border bg-card px-3 py-2.5">
      <Skeleton className="mt-0.5 size-9 shrink-0 rounded-md" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-32" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-4.5 w-12 rounded-full" />
          <Skeleton className="h-4.5 w-16 rounded-full" />
        </div>
      </div>
      <Skeleton className="size-7 shrink-0 rounded-md" />
    </div>
  )
}

export function FilesWorkspaceSkeleton() {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={_filesExtraT("filesExtra.text.k3b1423820c", { defaultValue: "Loading files" })}
      className="flex h-full min-h-0 flex-1 bg-background"
    >
      <FilesSidebarSkeleton />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden shrink-0 flex-col gap-3 border-b px-4 py-3 md:flex">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-8 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-56" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="h-8 w-16 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 flex-1 rounded-lg" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-28 rounded-md" />
          </div>
        </div>
        <div className="flex flex-col gap-2 px-4 pt-3 pb-2 md:hidden">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Skeleton className="size-8 rounded-md" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-7 w-16 rounded-md" />
          </div>
          <Skeleton className="h-8 w-full rounded-lg" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-7 w-20 rounded-md" />
            <Skeleton className="h-7 w-20 rounded-md" />
          </div>
        </div>
        <div className="flex-1 overflow-hidden p-4">
          <div className="flex flex-col gap-2 md:hidden">
            {LIST_SKELETON_KEYS.slice(0, 6).map((key) => (
              <FilesMobileCardSkeleton key={key} />
            ))}
          </div>
          <div className="hidden grid-cols-2 gap-3 md:grid lg:grid-cols-3 xl:grid-cols-4">
            {GRID_SKELETON_KEYS.map((key) => (
              <FilesGridCardSkeleton key={key} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function FilesContentSkeleton({
  viewMode,
}: Readonly<{
  viewMode: FilesViewMode
}>) {
  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {GRID_SKELETON_KEYS.map((key) => (
          <FilesGridCardSkeleton key={key} />
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-2 md:hidden">
        {LIST_SKELETON_KEYS.slice(0, 6).map((key) => (
          <FilesMobileCardSkeleton key={key} />
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <div className="flex items-center gap-4 border-b px-4 py-2.5">
          <Skeleton className="h-4 w-[36%]" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="hidden h-4 w-20 sm:block" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="ml-auto hidden h-4 w-24 xl:block" />
          <Skeleton className="size-4" />
        </div>
        {LIST_SKELETON_KEYS.map((key, index) => (
          <div key={key} className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0">
            <div className="flex w-[36%] min-w-0 items-center gap-3">
              <Skeleton className="size-6 shrink-0 rounded-md" />
              <Skeleton className={index % 2 === 0 ? "h-4 w-3/4" : "h-4 w-1/2"} />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="hidden h-5 w-16 rounded-full sm:block" />
            <Skeleton className="h-4 w-14" />
            <Skeleton className="ml-auto hidden h-4 w-24 xl:block" />
            <Skeleton className="size-7 rounded-md" />
          </div>
        ))}
      </div>
    </>
  )
}

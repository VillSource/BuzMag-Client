import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Skeleton } from "@/components/ui/skeleton"

const SKELETON_ROWS = ["r1", "r2", "r3", "r4", "r5", "r6"]
const DETAIL_ROWS = ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"]

export function OrgListSkeleton({ rows = 6 }: Readonly<{ rows?: number }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const items = SKELETON_ROWS.slice(0, rows)
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={_adminOrgT("organization.text.k84415cca0d", { defaultValue: "Loading records" })}
    >
      <div className="flex flex-col divide-y md:hidden">
        {items.map((id, index) => (
          <div key={id} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-3.5 w-14 shrink-0" />
                <Skeleton className={index % 2 === 0 ? "h-4 w-32" : "h-4 w-40"} />
              </div>
              <Skeleton className="h-3 w-44 max-w-full" />
              <Skeleton className="mt-0.5 h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>

      <div className="hidden flex-col md:flex">
        <div className="flex items-center gap-4 border-b px-4 py-2.5 md:px-6">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-[32%]" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="hidden h-4 w-20 lg:block" />
          <Skeleton className="ml-auto size-4" />
        </div>
        {items.map((id, index) => (
          <div
            key={id}
            className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0 md:px-6"
          >
            <Skeleton className="h-3.5 w-20 shrink-0" />
            <div className="flex w-[32%] min-w-0 flex-col gap-1.5">
              <Skeleton className={index % 2 === 0 ? "h-3.5 w-3/4" : "h-3.5 w-2/3"} />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="hidden h-3.5 w-24 lg:block" />
            <Skeleton className="ml-auto size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function OrgDetailSkeleton({
  tabs = 3,
  rows = 8,
  showActions = true,
}: Readonly<{
  tabs?: number
  rows?: number
  showActions?: boolean
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={_adminOrgT("organization.text.k448da06512", { defaultValue: "Loading details" })}
      className="flex min-h-0 flex-1 flex-col"
    >
      {tabs > 0 && (
        <div className="flex items-center gap-1 border-b px-4 py-2">
          {["t1", "t2", "t3", "t4", "t5"].slice(0, tabs).map((key, idx) => (
            <Skeleton
              key={key}
              className={idx === 0 ? "h-7 w-20 rounded-md" : "h-7 w-24 rounded-md"}
            />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-4 p-4">
        {showActions && (
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>
        )}
        <div className="divide-y rounded-lg border px-3">
          {DETAIL_ROWS.slice(0, rows).map((key, idx) => (
            <div
              key={key}
              className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <Skeleton className="h-3.5 w-28 shrink-0" />
              <Skeleton className={idx % 2 === 0 ? "h-4 w-44 max-w-full" : "h-4 w-32 max-w-full"} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function OrgNodeListSkeleton({ rows = 3 }: Readonly<{ rows?: number }>) {
  return (
    <div className="flex flex-col divide-y px-4">
      {SKELETON_ROWS.slice(0, rows).map((key) => (
        <div key={key} className="flex items-center justify-between gap-2 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-3.5 w-14 shrink-0" />
              <Skeleton className="h-4 w-36 max-w-full" />
              <Skeleton className="h-4.5 w-12 rounded-full" />
            </div>
            <Skeleton className="h-3 w-44 max-w-full" />
          </div>
          <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  )
}

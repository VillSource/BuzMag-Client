import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface AdminPaginationProps {
  pageNumber: number
  totalPages: number
  totalCount: number
  itemLabel: string
  hasPrevious: boolean
  hasNext: boolean
  onPageChange: (page: number) => void
}

export function AdminPagination({
  pageNumber,
  totalPages,
  totalCount,
  itemLabel,
  hasPrevious,
  hasNext,
  onPageChange,
}: Readonly<AdminPaginationProps>) {
  if (totalCount === 0) {
    return null
  }

  return (
    <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground md:px-6 md:py-2.5">
      <span className="tabular-nums">
        {totalPages > 1
          ? `Page ${pageNumber} of ${totalPages} · ${totalCount} ${itemLabel}`
          : `${totalCount} ${itemLabel}`}
      </span>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrevious}
            onClick={() => onPageChange(Math.max(1, pageNumber - 1))}
          >
            <ChevronLeftIcon />
            <span className="hidden sm:inline">Previous</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasNext}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRightIcon />
          </Button>
        </div>
      )}
    </div>
  )
}

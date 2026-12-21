import type * as React from "react"
import { CheckCircle2Icon, PencilIcon, Trash2Icon, XCircleIcon } from "lucide-react"
import {
  OrgDetailRow,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"

export interface CatalogDetailFrameProps {
  backLabel: string
  onBack: () => void
  title: string
  subtitle?: string
  code?: string
  isActive?: boolean
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEdit: () => void
  onToggleActive: () => void
  onDelete: () => void
  rows: Array<{ label: string; value: React.ReactNode }>
}

export function CatalogDetailFrame({
  backLabel,
  onBack,
  title,
  subtitle,
  code,
  isActive,
  isLoading,
  isError,
  onRetry,
  onEdit,
  onToggleActive,
  onDelete,
  rows,
}: CatalogDetailFrameProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={backLabel}
        onBack={onBack}
        title={title}
        subtitle={subtitle}
        badges={
          code ? (
            <>
              <Badge variant="outline" className="font-mono">
                {code}
              </Badge>
              {typeof isActive === "boolean" && (
                <OrgStatusBadge active={isActive} />
              )}
            </>
          ) : undefined
        }
        actions={
          code ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={onEdit}>
                <PencilIcon />
                Edit
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onToggleActive}
              >
                {isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
                {isActive ? "Deactivate" : "Activate"}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onDelete}
              >
                <Trash2Icon />
                Delete
              </Button>
            </>
          ) : undefined
        }
      />
      <ScrollArea className="min-h-0 flex-1">
        {isLoading ? (
          <div className="flex flex-col gap-3 p-6">
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError ? (
          <OrgErrorState
            title="Could not load record"
            description="Verify your connection or permissions and try again."
            onRetry={onRetry}
          />
        ) : (
          <div className="max-w-2xl p-4 md:p-6">
            <div className="divide-y rounded-lg border px-4">
              {rows.map((row) => (
                <OrgDetailRow
                  key={row.label}
                  label={row.label}
                  value={row.value}
                />
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  )
}

import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { CheckCircle2Icon, PencilIcon, Trash2Icon, XCircleIcon } from "lucide-react"
import {
  OrgDetailRow,
  OrgDetailSkeleton,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"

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
}: Readonly<CatalogDetailFrameProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  let body: React.ReactNode
  if (isLoading) {
    body = (
      <div className="max-w-2xl">
        <OrgDetailSkeleton tabs={0} rows={6} showActions={false} />
      </div>
    )
  } else if (isError) {
    body = (
      <OrgErrorState
        title={_adminOrgT("organization.text.k62e81477a3", {
          defaultValue: "Could not load record",
        })}
        description={_adminOrgT("organization.text.k04b28b8b42", {
          defaultValue: "Verify your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  } else {
    body = (
      <div className="max-w-2xl p-4 md:p-6">
        <div className="divide-y rounded-lg border px-4">
          {rows.map((row) => (
            <OrgDetailRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </div>
    )
  }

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
              {typeof isActive === "boolean" && <OrgStatusBadge active={isActive} />}
            </>
          ) : undefined
        }
        actions={
          code ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={onEdit}>
                <PencilIcon />
                {_adminOrgT("organization.text.k5301648dcf", { defaultValue: "Edit" })}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onToggleActive}>
                {isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
                {isActive
                  ? _adminOrgT("organization.text.kd65ded9428", { defaultValue: "Deactivate" })
                  : _adminOrgT("organization.text.k92ef08325a", { defaultValue: "Activate" })}
              </Button>
              <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
                <Trash2Icon />
                {_adminOrgT("organization.text.kf6fdbe48dc", { defaultValue: "Delete" })}
              </Button>
            </>
          ) : undefined
        }
      />
      <ScrollArea className="min-h-0 flex-1">{body}</ScrollArea>
    </div>
  )
}

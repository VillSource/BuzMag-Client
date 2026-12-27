import type { JobDetailResponse } from "@/api/generated/types/JobDetailResponse"
import type { JobFamilyDetailResponse } from "@/api/generated/types/JobFamilyDetailResponse"
import type { JobGradeDetailResponse } from "@/api/generated/types/JobGradeDetailResponse"
import {
  OrgDetailRow,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import {
  formatOrgDate,
  toSafeNumber,
} from "@/lib/organization/org-api-parsers"

export function JobInspectPanel({
  inspectRefId,
  detail,
  onClose,
  onOpenFullPage,
}: Readonly<{
  inspectRefId: string | null
  detail: JobDetailResponse | undefined
  onClose: () => void
  onOpenFullPage: (refId: string) => void
}>) {
  const rows = detail
    ? [
        { label: "Code", value: detail.code },
        { label: "Name", value: detail.name },
        { label: "International name", value: detail.intlName },
        { label: "Job family", value: detail.family?.name ?? "—" },
        {
          label: "Job grade",
          value: `${detail.jobGrade.name} (${detail.jobGrade.code})`,
        },
        { label: "Status", value: <OrgStatusBadge active={detail.isActive} /> },
        { label: "Description", value: detail.description || "—" },
        { label: "Created", value: formatOrgDate(detail.createdOnUtc) },
      ]
    : []

  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
        }
      }}
      title={detail?.name ?? "Job details"}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <div className="divide-y p-4">
        {rows.map((r) => (
          <OrgDetailRow key={r.label} label={r.label} value={r.value} />
        ))}
      </div>
    </OrgResponsivePanel>
  )
}

export function JobFamilyInspectPanel({
  inspectRefId,
  detail,
  onClose,
  onOpenFullPage,
}: Readonly<{
  inspectRefId: string | null
  detail: JobFamilyDetailResponse | undefined
  onClose: () => void
  onOpenFullPage: (refId: string) => void
}>) {
  const rows = detail
    ? [
        { label: "Code", value: detail.code },
        { label: "Name", value: detail.name },
        { label: "International name", value: detail.intlName },
        { label: "Status", value: <OrgStatusBadge active={detail.isActive} /> },
        { label: "Description", value: detail.description || "—" },
        { label: "Created", value: formatOrgDate(detail.createdOnUtc) },
      ]
    : []

  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
        }
      }}
      title={detail?.name ?? "Job family details"}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <div className="divide-y p-4">
        {rows.map((r) => (
          <OrgDetailRow key={r.label} label={r.label} value={r.value} />
        ))}
      </div>
    </OrgResponsivePanel>
  )
}

export function JobGradeInspectPanel({
  inspectRefId,
  detail,
  onClose,
  onOpenFullPage,
}: Readonly<{
  inspectRefId: string | null
  detail: JobGradeDetailResponse | undefined
  onClose: () => void
  onOpenFullPage: (refId: string) => void
}>) {
  const rows = detail
    ? [
        { label: "Code", value: detail.code },
        { label: "Name", value: detail.name },
        { label: "International name", value: detail.intlName },
        { label: "Rank order", value: toSafeNumber(detail.rankOrder) },
        { label: "Level category", value: detail.category || "—" },
        { label: "Status", value: <OrgStatusBadge active={detail.isActive} /> },
        { label: "Description", value: detail.description || "—" },
        { label: "Created", value: formatOrgDate(detail.createdOnUtc) },
      ]
    : []

  return (
    <OrgResponsivePanel
      open={Boolean(inspectRefId)}
      onOpenChange={(o) => {
        if (!o) {
          onClose()
        }
      }}
      title={detail?.name ?? "Job grade details"}
      description={detail?.code}
      onOpenFullPage={inspectRefId ? () => onOpenFullPage(inspectRefId) : undefined}
    >
      <div className="divide-y p-4">
        {rows.map((r) => (
          <OrgDetailRow key={r.label} label={r.label} value={r.value} />
        ))}
      </div>
    </OrgResponsivePanel>
  )
}

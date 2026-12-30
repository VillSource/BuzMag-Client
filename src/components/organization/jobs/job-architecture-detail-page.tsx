import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { JobDetailResponse } from "@/api/generated/types/JobDetailResponse"
import { CatalogDetailFrame } from "@/components/organization/jobs/catalog-detail-frame"
import {
  FamilyDetailView,
  GradeDetailView,
  UnitTypeDetailView,
} from "@/components/organization/jobs/job-catalog-detail-views"
import { JobFormModal } from "@/components/organization/jobs/job-form-modal"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { useOrgJobDetailQuery, useOrgJobMutations } from "@/hooks/use-org-jobs"
import { formatOrgDate } from "@/lib/organization/org-api-parsers"

function buildJobRows(item: JobDetailResponse | undefined) {
  if (!item) {
    return []
  }
  return [
    { label: "Code", value: item.code },
    { label: "Name", value: item.name },
    { label: "International name", value: item.intlName },
    { label: "Job family", value: item.family?.name ?? "—" },
    {
      label: "Job grade",
      value: `${item.jobGrade.name} (${item.jobGrade.code})`,
    },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
    { label: "Last modified", value: formatOrgDate(item.lastModifiedOnUtc) },
  ]
}

export function JobDetailView({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const query = useOrgJobDetailQuery(refId)
  const mut = useOrgJobMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [delOpen, setDelOpen] = React.useState(false)
  const item = query.data
  const targetName = item ? `${item.code} — ${item.name}` : refId

  return (
    <>
      <CatalogDetailFrame
        backLabel={_adminOrgT("orgUi.jobs.detail.backToList")}
        onBack={() => void navigate({ to: "/organization/jobs" })}
        title={item?.name ?? _adminOrgT("orgUi.jobs.detail.fallbackTitle")}
        subtitle={item?.intlName}
        code={item?.code}
        isActive={item?.isActive}
        isLoading={query.isLoading}
        isError={query.isError || !item}
        onRetry={() => void query.refetch()}
        onEdit={() => setEditOpen(true)}
        onToggleActive={() => {
          if (!item) return
          if (item.isActive) {
            void mut.deactivateJob(refId)
          } else {
            void mut.activateJob(refId)
          }
        }}
        onDelete={() => setDelOpen(true)}
        rows={buildJobRows(item)}
      />
      <JobFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mut.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mut.createJob}
        onUpdate={mut.updateJob}
      />
      <OrgDeleteDialog
        open={delOpen}
        title={_adminOrgT("organization.text.k72591db2be", { defaultValue: "Delete job?" })}
        targetName={targetName}
        description="will be soft-deleted."
        isPending={mut.isDeleting}
        onOpenChange={setDelOpen}
        onConfirm={async () => {
          await mut.deleteJob(refId)
          void navigate({ to: "/organization/jobs" })
        }}
      />
    </>
  )
}

export function JobArchitectureDetailPage({
  kind,
  refId,
}: Readonly<{
  kind: string
  refId: string
}>) {
  if (kind === "families") {
    return <FamilyDetailView refId={refId} />
  }
  if (kind === "grades") {
    return <GradeDetailView refId={refId} />
  }
  if (kind === "unit-types") {
    return <UnitTypeDetailView refId={refId} />
  }
  return <JobDetailView refId={refId} />
}

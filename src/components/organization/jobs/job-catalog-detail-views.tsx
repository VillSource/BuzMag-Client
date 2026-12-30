import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { JobFamilyDetailResponse } from "@/api/generated/types/JobFamilyDetailResponse"
import type { JobGradeDetailResponse } from "@/api/generated/types/JobGradeDetailResponse"
import type { OrganizationUnitTypeDetailResponse } from "@/api/generated/types/OrganizationUnitTypeDetailResponse"
import { CatalogDetailFrame } from "@/components/organization/jobs/catalog-detail-frame"
import { JobFamilyFormModal } from "@/components/organization/jobs/job-family-form-modal"
import { JobGradeFormModal } from "@/components/organization/jobs/job-grade-form-modal"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { UnitTypeFormModal } from "@/components/organization/units/unit-type-form-modal"
import {
  useOrgJobFamilyDetailQuery,
  useOrgJobFamilyMutations,
  useOrgJobGradeDetailQuery,
  useOrgJobGradeMutations,
} from "@/hooks/use-org-job-catalogs"
import { useOrgUnitTypeDetailQuery, useOrgUnitTypeMutations } from "@/hooks/use-org-unit-types"
import { formatOrgDate, toSafeNumber } from "@/lib/organization/org-api-parsers"

function buildFamilyRows(item: JobFamilyDetailResponse | undefined) {
  if (!item) {
    return []
  }
  return [
    { label: "Code", value: item.code },
    { label: "Name", value: item.name },
    { label: "International name", value: item.intlName },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
    { label: "Last modified", value: formatOrgDate(item.lastModifiedOnUtc) },
  ]
}

function buildGradeRows(item: JobGradeDetailResponse | undefined, t: (key: string) => string) {
  if (!item) {
    return []
  }
  return [
    { label: "Code", value: item.code },
    { label: "Name", value: item.name },
    { label: "International name", value: item.intlName },
    { label: t("orgUi.jobGrades.fields.rankOrder"), value: toSafeNumber(item.rankOrder) },
    { label: t("orgUi.jobGrades.fields.levelCategory"), value: item.category || "—" },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
    { label: "Last modified", value: formatOrgDate(item.lastModifiedOnUtc) },
  ]
}

function buildUnitTypeRows(
  item: OrganizationUnitTypeDetailResponse | undefined,
  t: (key: string) => string
) {
  if (!item) {
    return []
  }
  return [
    { label: "Code", value: item.code },
    { label: "Name", value: item.name },
    { label: "International name", value: item.intlName },
    { label: t("orgUi.unitTypes.fields.hierarchyLevel"), value: toSafeNumber(item.level) },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
    { label: "Last modified", value: formatOrgDate(item.lastModifiedOnUtc) },
  ]
}

export function FamilyDetailView({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const query = useOrgJobFamilyDetailQuery(refId)
  const mut = useOrgJobFamilyMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [delOpen, setDelOpen] = React.useState(false)
  const item = query.data
  const targetName = item ? `${item.code} — ${item.name}` : refId

  const goBack = () => void navigate({ to: "/organization/job-families" })

  return (
    <>
      <CatalogDetailFrame
        backLabel={_adminOrgT("orgUi.jobFamilies.detail.backToList")}
        onBack={goBack}
        title={item?.name ?? _adminOrgT("orgUi.jobFamilies.detail.fallbackTitle")}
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
            void mut.deactivateFamily(refId)
          } else {
            void mut.activateFamily(refId)
          }
        }}
        onDelete={() => setDelOpen(true)}
        rows={buildFamilyRows(item)}
      />
      <JobFamilyFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mut.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mut.createFamily}
        onUpdate={mut.updateFamily}
      />
      <OrgDeleteDialog
        open={delOpen}
        title={_adminOrgT("organization.text.kebed7a8c71", { defaultValue: "Delete job family?" })}
        targetName={targetName}
        description="will be soft-deleted."
        isPending={mut.isDeleting}
        onOpenChange={setDelOpen}
        onConfirm={async () => {
          await mut.deleteFamily(refId)
          goBack()
        }}
      />
    </>
  )
}

export function GradeDetailView({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const query = useOrgJobGradeDetailQuery(refId)
  const mut = useOrgJobGradeMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [delOpen, setDelOpen] = React.useState(false)
  const item = query.data
  const targetName = item ? `${item.code} — ${item.name}` : refId

  const goBack = () => void navigate({ to: "/organization/job-grades" })

  return (
    <>
      <CatalogDetailFrame
        backLabel={_adminOrgT("orgUi.jobGrades.detail.backToList")}
        onBack={goBack}
        title={item?.name ?? _adminOrgT("orgUi.jobGrades.detail.fallbackTitle")}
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
            void mut.deactivateGrade(refId)
          } else {
            void mut.activateGrade(refId)
          }
        }}
        onDelete={() => setDelOpen(true)}
        rows={buildGradeRows(item, _adminOrgT)}
      />
      <JobGradeFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mut.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mut.createGrade}
        onUpdate={mut.updateGrade}
      />
      <OrgDeleteDialog
        open={delOpen}
        title={_adminOrgT("organization.text.ka1bc8f5b70", { defaultValue: "Delete job grade?" })}
        targetName={targetName}
        description="will be soft-deleted."
        isPending={mut.isDeleting}
        onOpenChange={setDelOpen}
        onConfirm={async () => {
          await mut.deleteGrade(refId)
          goBack()
        }}
      />
    </>
  )
}

export function UnitTypeDetailView({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const query = useOrgUnitTypeDetailQuery(refId)
  const mut = useOrgUnitTypeMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [delOpen, setDelOpen] = React.useState(false)
  const item = query.data
  const targetName = item ? `${item.code} — ${item.name}` : refId

  const goBack = () => void navigate({ to: "/organization/unit-types" })

  return (
    <>
      <CatalogDetailFrame
        backLabel={_adminOrgT("orgUi.unitTypes.detail.backToList")}
        onBack={goBack}
        title={item?.name ?? _adminOrgT("orgUi.unitTypes.detail.fallbackTitle")}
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
            void mut.deactivateUnitType(refId)
          } else {
            void mut.activateUnitType(refId)
          }
        }}
        onDelete={() => setDelOpen(true)}
        rows={buildUnitTypeRows(item, _adminOrgT)}
      />
      <UnitTypeFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mut.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mut.createUnitType}
        onUpdate={mut.updateUnitType}
      />
      <OrgDeleteDialog
        open={delOpen}
        title={_adminOrgT("organization.text.kf99581b5da", { defaultValue: "Delete unit type?" })}
        targetName={targetName}
        description="will be removed."
        isPending={mut.isDeleting}
        onOpenChange={setDelOpen}
        onConfirm={async () => {
          await mut.deleteUnitType(refId)
          goBack()
        }}
      />
    </>
  )
}

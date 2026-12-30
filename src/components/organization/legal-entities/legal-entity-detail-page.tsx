import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PencilIcon, Trash2Icon } from "lucide-react"
import { LegalEntityDetailContent } from "@/components/organization/legal-entities/legal-entity-detail-content"
import { LegalEntityFormModal } from "@/components/organization/legal-entities/legal-entity-form-modal"
import { OrgDeleteDialog } from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  useOrgLegalEntityDetailQuery,
  useOrgLegalEntityMutations,
} from "@/hooks/use-org-legal-entities"

export function LegalEntityDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const detailQuery = useOrgLegalEntityDetailQuery(refId)
  const mutations = useOrgLegalEntityMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)

  const entity = detailQuery.data

  const handleConfirmDelete = async () => {
    try {
      await mutations.deleteLegalEntity(refId)
      setDeleteOpen(false)
      void navigate({ to: "/organization/legal-entities" })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={_adminOrgT("orgUi.legalEntities.detail.backToList")}
        onBack={() => void navigate({ to: "/organization/legal-entities" })}
        title={entity?.legalName ?? _adminOrgT("orgUi.legalEntities.detail.fallbackTitle")}
        subtitle={entity?.intlName}
        badges={
          entity ? (
            <>
              <Badge variant="outline" className="font-mono">
                {entity.code}
              </Badge>
              <Badge variant="secondary">{entity.countryCode}</Badge>
              <Badge variant="outline">{entity.baseCurrency}</Badge>
            </>
          ) : undefined
        }
        actions={
          entity ? (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <PencilIcon />
                {_adminOrgT("organization.text.k5301648dcf", { defaultValue: "Edit" })}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2Icon />
                {_adminOrgT("organization.text.kf6fdbe48dc", { defaultValue: "Delete" })}
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <LegalEntityDetailContent
          entity={entity}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          isSavingProfile={mutations.isUpdatingProfile}
          onRetry={() => void detailQuery.refetch()}
          onEdit={() => setEditOpen(true)}
          onDelete={() => setDeleteOpen(true)}
          onSaveProfile={mutations.updateProfile}
        />
      </div>

      <LegalEntityFormModal
        open={editOpen}
        entity={entity ?? null}
        isPending={mutations.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mutations.createLegalEntity}
        onUpdate={mutations.updateLegalEntity}
      />

      <OrgDeleteDialog
        open={deleteOpen}
        title={_adminOrgT("organization.text.k76858a31cb", {
          defaultValue: "Delete legal entity?",
        })}
        targetName={entity ? `${entity.code} — ${entity.legalName}` : refId}
        description="and all associated tax branches will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={setDeleteOpen}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}

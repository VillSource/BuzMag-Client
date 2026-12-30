import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { PositionDetailContent } from "@/components/organization/positions/position-detail-content"
import { PositionFormModal } from "@/components/organization/positions/position-form-modal"
import {
  OrgDeleteDialog,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { OrgDetailPageHeader } from "@/components/organization/shared/org-page-header"
import { Badge } from "@/components/ui/badge"
import { useOrgPositionDetailQuery, useOrgPositionMutations } from "@/hooks/use-org-positions"

export function PositionDetailPage({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const detailQuery = useOrgPositionDetailQuery(refId)
  const mutations = useOrgPositionMutations()
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)

  const item = detailQuery.data

  const handleDelete = async () => {
    try {
      await mutations.deletePosition(refId)
      setDeleteOpen(false)
      void navigate({ to: "/organization/positions" })
    } catch {
      // Handled by toast.
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <OrgDetailPageHeader
        backLabel={_adminOrgT("orgUi.positions.detail.backToList")}
        onBack={() => void navigate({ to: "/organization/positions" })}
        title={item?.title ?? _adminOrgT("orgUi.positions.detail.fallbackTitle")}
        subtitle={item?.intlTitle}
        badges={
          item ? (
            <>
              <Badge variant="outline" className="font-mono">
                {item.code}
              </Badge>
              <Badge variant="secondary">{item.jobGrade.code}</Badge>
              {item.isLeadership && (
                <Badge variant="outline">
                  {_adminOrgT("organization.text.kf5427e8f6f", { defaultValue: "Leadership" })}
                </Badge>
              )}
              <OrgStatusBadge active={item.isActive} />
            </>
          ) : undefined
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <PositionDetailContent
          item={item}
          isLoading={detailQuery.isLoading}
          isError={detailQuery.isError}
          onRetry={() => void detailQuery.refetch()}
          onEdit={() => setEditOpen(true)}
          onToggleActive={(target) => {
            if (target.isActive) {
              void mutations.deactivatePosition(target.refId)
            } else {
              void mutations.activatePosition(target.refId)
            }
          }}
          onDelete={() => setDeleteOpen(true)}
          onNavigatePosition={(posId) =>
            void navigate({
              to: "/organization/positions/$refId",
              params: { refId: posId },
            })
          }
        />
      </div>

      <PositionFormModal
        open={editOpen}
        item={item ?? null}
        isPending={mutations.isUpdating}
        onOpenChange={setEditOpen}
        onCreate={mutations.createPosition}
        onUpdate={mutations.updatePosition}
      />

      <OrgDeleteDialog
        open={deleteOpen}
        title={_adminOrgT("organization.text.kbec1c18b72", { defaultValue: "Delete position?" })}
        targetName={item ? `${item.code} — ${item.title}` : refId}
        description="will be soft-deleted."
        isPending={mutations.isDeleting}
        onOpenChange={setDeleteOpen}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

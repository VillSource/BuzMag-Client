import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { BriefcaseIcon, PlusIcon } from "lucide-react"
import type { PositionSummaryResponse } from "@/api/generated/types/PositionSummaryResponse"
import { PositionsTable } from "@/components/organization/positions/positions-table"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"

export { PositionsOverlays } from "@/components/organization/positions/positions-overlays"
export { PositionsToolbar } from "@/components/organization/positions/positions-toolbar"

export function PositionsBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: PositionSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: PositionSummaryResponse) => void
  onDelete: (item: PositionSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kb4f50e604c", {
          defaultValue: "Could not load positions",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<BriefcaseIcon />}
        title={_adminOrgT("organization.text.k7cd87b5d57", { defaultValue: "No positions found" })}
        description={_adminOrgT("organization.text.k5b3f8156e1", {
          defaultValue: "Create positions to establish reporting chains and headcount seats.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.ke1eb189e82", { defaultValue: "Add position" })}
          </Button>
        }
      />
    )
  }
  return (
    <PositionsTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onDelete={onDelete}
    />
  )
}

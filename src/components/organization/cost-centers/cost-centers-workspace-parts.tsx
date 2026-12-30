import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon, WalletIcon } from "lucide-react"
import type { CostCenterSummaryResponse } from "@/api/generated/types/CostCenterSummaryResponse"
import { CostCentersTable } from "@/components/organization/cost-centers/cost-centers-table"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { Button } from "@/components/ui/button"

export { CostCentersOverlays } from "@/components/organization/cost-centers/cost-centers-overlays"
export { CostCentersToolbar } from "@/components/organization/cost-centers/cost-centers-toolbar"

export function CostCentersBody({
  isLoading,
  isError,
  items,
  onRetry,
  onCreate,
  onInspect,
  onOpenFullPage,
  onEdit,
  onToggleActive,
  onTogglePosting,
  onDelete,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  items: CostCenterSummaryResponse[]
  onRetry: () => void
  onCreate: () => void
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: CostCenterSummaryResponse) => void
  onTogglePosting: (item: CostCenterSummaryResponse) => void
  onDelete: (item: CostCenterSummaryResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kb2f1eb5890", {
          defaultValue: "Could not load cost centers",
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
        icon={<WalletIcon />}
        title={_adminOrgT("organization.text.k0084625a8d", {
          defaultValue: "No cost centers found",
        })}
        description={_adminOrgT("organization.text.k8f8ac9d989", {
          defaultValue: "Create a cost center to map financial functions and posting controls.",
        })}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {_adminOrgT("organization.text.kc4aeed290d", { defaultValue: "Add cost center" })}
          </Button>
        }
      />
    )
  }
  return (
    <CostCentersTable
      items={items}
      onInspect={onInspect}
      onOpenFullPage={onOpenFullPage}
      onEdit={onEdit}
      onToggleActive={onToggleActive}
      onTogglePosting={onTogglePosting}
      onDelete={onDelete}
    />
  )
}

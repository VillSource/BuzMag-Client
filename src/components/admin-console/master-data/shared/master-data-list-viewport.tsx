import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { PencilIcon, PowerIcon, StarIcon, Trash2Icon } from "lucide-react"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
} from "@/components/admin-console/shared/admin-list-states"
import { Button } from "@/components/ui/button"

export interface MasterDataListViewportProps {
  isLoading: boolean
  isError: boolean
  isEmpty: boolean
  errorTitle: string
  errorDescription: string
  onRetry: () => void
  emptyIcon: React.ReactNode
  emptyTitle: string
  emptyDescription: string
  mobileContent: React.ReactNode
  desktopContent: React.ReactNode
}

export function MasterDataListViewport({
  isLoading,
  isError,
  isEmpty,
  errorTitle,
  errorDescription,
  onRetry,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  mobileContent,
  desktopContent,
}: Readonly<MasterDataListViewportProps>) {
  if (isLoading) {
    return <AdminListSkeleton />
  }
  if (isError) {
    return <AdminErrorState title={errorTitle} description={errorDescription} onRetry={onRetry} />
  }
  if (isEmpty) {
    return <AdminEmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="divide-y md:hidden">{mobileContent}</div>
      <div className="hidden md:block">{desktopContent}</div>
    </div>
  )
}

export function MasterDataDetailActions({
  isActive,
  isDefault,
  onSetDefault,
  isSettingDefault,
  onEdit,
  onToggleActive,
  isTogglingActive,
  onDelete,
}: Readonly<{
  isActive: boolean
  isDefault?: boolean
  onSetDefault?: () => void
  isSettingDefault?: boolean
  onEdit: () => void
  onToggleActive: () => void
  isTogglingActive?: boolean
  onDelete: () => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {onSetDefault && !isDefault && isActive && (
        <Button size="sm" variant="outline" disabled={isSettingDefault} onClick={onSetDefault}>
          <StarIcon />
          {_adminOrgT("adminConsole.text.k6eaa24bb52", { defaultValue: "Set Default" })}
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={onEdit}>
        <PencilIcon />
        {_adminOrgT("adminConsole.text.k5301648dcf", { defaultValue: "Edit" })}
      </Button>
      <Button size="sm" variant="outline" disabled={isTogglingActive} onClick={onToggleActive}>
        <PowerIcon />
        {isActive
          ? _adminOrgT("adminConsole.text.kd65ded9428", { defaultValue: "Deactivate" })
          : _adminOrgT("adminConsole.text.k92ef08325a", { defaultValue: "Activate" })}
      </Button>
      <Button
        size="sm"
        variant="destructive"
        aria-label={_adminOrgT("adminConsole.text.kf6fdbe48dc", { defaultValue: "Delete" })}
        onClick={onDelete}
      >
        <Trash2Icon />
      </Button>
    </div>
  )
}

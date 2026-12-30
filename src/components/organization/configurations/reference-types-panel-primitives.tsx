import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { BookOpenIcon, LockIcon } from "lucide-react"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgListSkeleton,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"

export function ReadOnlyBanner({ count }: Readonly<{ count: number }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
      <Badge variant="outline" className="gap-1 font-normal">
        <LockIcon className="size-3" />
        {_adminOrgT("organization.text.k0345b46a11", { defaultValue: "System-managed" })}
      </Badge>
      <span className="hidden sm:inline">
        {_adminOrgT("orgUi.referenceTypes.entriesCount", { count })}
      </span>
    </div>
  )
}

export function ReferenceTabState({
  isLoading,
  isError,
  count,
  emptyTitle,
  onRetry,
  children,
}: Readonly<{
  isLoading: boolean
  isError: boolean
  count: number
  emptyTitle: string
  onRetry: () => void
  children: React.ReactNode
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return <OrgListSkeleton />
  }
  if (isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k9d7afb2317", {
          defaultValue: "Could not load reference types",
        })}
        description={_adminOrgT("organization.text.kb915111f1a", {
          defaultValue: "Check your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }
  if (count === 0) {
    return (
      <OrgEmptyState
        icon={<BookOpenIcon />}
        title={emptyTitle}
        description={_adminOrgT("organization.text.kd85112146c", {
          defaultValue: "No system reference entries matched the current filter.",
        })}
      />
    )
  }
  return <>{children}</>
}

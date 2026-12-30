import { translateAdminOrgLabel } from "@/components/admin-console/shared/admin-org-labels"
import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { Badge } from "@/components/ui/badge"

export interface DetailFieldItem {
  label: string
  value: React.ReactNode
  mono?: boolean
  fullWidth?: boolean
}

export function MasterDataDetailGrid({
  fields,
}: Readonly<{
  fields: DetailFieldItem[]
}>) {
  const { t } = useAdminOrgTranslation()
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.label} className={field.fullWidth ? "sm:col-span-2" : undefined}>
          <dt className="text-xs font-medium text-muted-foreground">
            {translateAdminOrgLabel(t, field.label)}
          </dt>
          <dd
            className={
              field.mono ? "mt-0.5 font-mono text-sm break-all" : "mt-0.5 text-sm break-words"
            }
          >
            {field.value === null || field.value === undefined || field.value === "" ? (
              <span className="text-muted-foreground">—</span>
            ) : (
              field.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function MasterDataStatusBadges({
  isActive,
  isDefault,
  isSystemSeeded,
}: Readonly<{
  isActive: boolean
  isDefault?: boolean
  isSystemSeeded?: boolean
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={isActive ? "default" : "secondary"}>
        {isActive
          ? _adminOrgT("adminConsole.text.ka733b809d2", { defaultValue: "Active" })
          : _adminOrgT("adminConsole.text.k09af574c7f", { defaultValue: "Inactive" })}
      </Badge>
      {isDefault && (
        <Badge variant="outline">
          {_adminOrgT("adminConsole.text.k808d7dca8a", { defaultValue: "Default" })}
        </Badge>
      )}
      {isSystemSeeded && (
        <Badge variant="outline" className="text-muted-foreground">
          {_adminOrgT("adminUi.shared.badges.system")}
        </Badge>
      )}
    </div>
  )
}

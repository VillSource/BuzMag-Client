import { useTranslation as useProfileTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { Badge } from "@/components/ui/badge"

export function ProfileSettingsSectionHeader({
  title,
  description,
  dataSource,
  action,
}: Readonly<{
  title: string
  description?: string
  dataSource?: "live" | "mock"
  action?: React.ReactNode
}>) {
  const { t: _profileT } = useProfileTranslation()
  return (
    <div className="mb-5 flex flex-col gap-2 border-b pb-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          {dataSource === "live" && (
            <Badge variant="secondary" className="text-[10px] font-medium">
              {_profileT("profile.text.k618bed8109", { defaultValue: "Live API" })}
            </Badge>
          )}
          {dataSource === "mock" && (
            <Badge variant="outline" className="text-[10px] font-medium">
              {_profileT("profile.text.kbfdb450f09", { defaultValue: "ERP Preview" })}
            </Badge>
          )}
        </div>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function ProfileSettingsRow({
  label,
  value,
  trailing,
}: Readonly<{
  label: string
  value: React.ReactNode
  trailing?: React.ReactNode
}>) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <div className="flex min-w-0 items-center gap-2 text-right font-medium">
        <span className="truncate">{value === 0 ? value : value || "—"}</span>
        {trailing}
      </div>
    </div>
  )
}

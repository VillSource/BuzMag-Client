import * as React from "react"
import { useTranslation as useProfileTranslation } from "react-i18next"
import { SearchIcon } from "lucide-react"
import { ProfileSettingsSectionHeader } from "@/components/profile/profile-section-header"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"

export function PermissionsListCard({ permissions }: Readonly<{ permissions: string[] }>) {
  const { t: _profileT } = useProfileTranslation()
  const [permQuery, setPermQuery] = React.useState("")

  const filteredPermissions = React.useMemo(() => {
    const q = permQuery.trim().toLowerCase()
    if (!q) {
      return permissions
    }
    return permissions.filter((perm) => perm.toLowerCase().includes(q))
  }, [permQuery, permissions])

  return (
    <div>
      <ProfileSettingsSectionHeader
        title={_profileT("profile.dynamic.permissions", { count: permissions.length })}
        description={_profileT("profile.text.k78dcaafd9b", {
          defaultValue: "Effective permission claims assigned to your account.",
        })}
        dataSource="live"
        action={
          permissions.length > 0 ? (
            <div className="relative w-48 sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={permQuery}
                onChange={(e) => setPermQuery(e.target.value)}
                placeholder={_profileT("profile.text.k867953898c", {
                  defaultValue: "Filter permissions...",
                })}
                className="h-8 pl-8 text-xs"
              />
            </div>
          ) : null
        }
      />
      {filteredPermissions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {permissions.length === 0
            ? _profileT("profile.dynamic.noClaims")
            : _profileT("profile.dynamic.noMatches")}
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 rounded-lg border p-4">
          {filteredPermissions.map((perm) => (
            <Badge key={perm} variant="outline" className="font-mono text-[11px]">
              {perm}
            </Badge>
          ))}
        </div>
      )}
    </div>
  )
}

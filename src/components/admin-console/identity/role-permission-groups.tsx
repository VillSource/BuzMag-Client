import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import type { PermissionResourceGroup } from "@/lib/identity/identity-api-parsers"

function PermissionGroupSection({
  group,
  selected,
  disabled,
  onToggleEntry,
  onToggleGroup,
}: Readonly<{
  group: PermissionResourceGroup
  selected: Set<string>
  disabled: boolean
  onToggleEntry: (name: string, checked: boolean) => void
  onToggleGroup: (names: string[], checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const names = group.entries.map((entry) => entry.name)
  const selectedCount = names.filter((name) => selected.has(name)).length
  const allSelected = names.length > 0 && selectedCount === names.length

  return (
    <div className="flex flex-col gap-2 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {group.resource}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={disabled}
          onClick={() => onToggleGroup(names, !allSelected)}
        >
          {allSelected
            ? _adminOrgT("adminUi.identity.roles.permissions.clearGroup")
            : _adminOrgT("adminUi.shared.actions.selectAll")}
        </Button>
      </div>

      <div className="flex flex-col divide-y rounded-lg border">
        {group.entries.map((entry) => (
          <label
            key={entry.name}
            className="flex cursor-pointer items-start gap-3 px-3 py-2.5 text-sm"
          >
            <Checkbox
              checked={selected.has(entry.name)}
              disabled={disabled}
              onCheckedChange={(checked) => onToggleEntry(entry.name, Boolean(checked))}
              className="mt-0.5"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{entry.action}</span>
                {entry.isRoot && (
                  <Badge variant="secondary">
                    {_adminOrgT("adminConsole.text.ke96857c58f", { defaultValue: "Root" })}
                  </Badge>
                )}
                {entry.isBasic && (
                  <Badge variant="outline">
                    {_adminOrgT("adminConsole.text.kaa2c96dacf", { defaultValue: "Basic" })}
                  </Badge>
                )}
              </div>
              {entry.description && (
                <span className="text-xs text-muted-foreground">{entry.description}</span>
              )}
            </div>
          </label>
        ))}
      </div>
    </div>
  )
}

export function PermissionListContent({
  isLoading,
  groups,
  selected,
  isSaving,
  onToggleEntry,
  onToggleGroup,
}: Readonly<{
  isLoading: boolean
  groups: PermissionResourceGroup[]
  selected: Set<string>
  isSaving: boolean
  onToggleEntry: (name: string, checked: boolean) => void
  onToggleGroup: (names: string[], checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return (
      <div className="flex flex-col divide-y px-4">
        {["g1", "g2"].map((groupKey) => (
          <div key={groupKey} className="flex flex-col gap-2 py-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-6 w-16 rounded-md" />
            </div>
            <div className="flex flex-col divide-y rounded-lg border">
              {["p1", "p2", "p3"].map((itemKey) => (
                <div key={itemKey} className="flex items-start gap-3 px-3 py-2.5">
                  <Skeleton className="mt-0.5 size-4 shrink-0 rounded" />
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-28" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }
  if (groups.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k2b4e7f3955", {
          defaultValue: "No matching permissions found.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {groups.map((group) => (
        <PermissionGroupSection
          key={group.resource}
          group={group}
          selected={selected}
          disabled={isSaving}
          onToggleEntry={onToggleEntry}
          onToggleGroup={onToggleGroup}
        />
      ))}
    </div>
  )
}

import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export function GroupDefaultToggle({
  checked,
  disabled,
  onChange,
}: Readonly<{
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">
          {_adminOrgT("adminConsole.text.k8c7ebbfa7b", { defaultValue: "Default group" })}
        </span>
        <span className="text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.kb76d1ad998", {
            defaultValue: "Automatically assign newly registered users.",
          })}
        </span>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => onChange(Boolean(next))}
      />
    </div>
  )
}

export function GroupRolesSelector({
  roles,
  selectedRoleIds,
  isPending,
  onToggleRole,
}: Readonly<{
  roles: IdentityRole[]
  selectedRoleIds: Set<string>
  isPending: boolean
  onToggleRole: (roleId: string, checked: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Field>
      <FieldLabel>
        {_adminOrgT("adminConsole.text.kff80b7c5da", { defaultValue: "Assigned roles" })}
      </FieldLabel>
      {roles.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {_adminOrgT("adminConsole.text.k3307bd1b34", {
            defaultValue: "No roles available to assign.",
          })}
        </p>
      ) : (
        <ScrollArea className="max-h-44 rounded-lg border">
          <div className="flex flex-col divide-y">
            {roles.map((role) => (
              <label
                key={role.id}
                className="flex cursor-pointer items-center gap-2.5 px-3 py-2 text-sm"
              >
                <Checkbox
                  checked={selectedRoleIds.has(role.id)}
                  disabled={isPending}
                  onCheckedChange={(checked) => onToggleRole(role.id, Boolean(checked))}
                />
                <span className="truncate font-medium">{role.name}</span>
              </label>
            ))}
          </div>
        </ScrollArea>
      )}
    </Field>
  )
}

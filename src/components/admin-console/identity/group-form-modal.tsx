import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { IdentityGroup, IdentityRole } from "@/lib/identity/identity-api-parsers"

export interface GroupFormPayload {
  name: string
  description: string | null
  isDefault: boolean
  roleIds: string[]
}

export interface GroupFormModalProps {
  open: boolean
  editingGroup: IdentityGroup | null
  roles: IdentityRole[]
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: GroupFormPayload) => Promise<unknown>
}

function GroupDefaultToggle({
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

function GroupRolesSelector({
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

function GroupFormBody({
  editingGroup,
  roles,
  isPending,
  onClose,
  onSubmit,
}: Readonly<{
  editingGroup: IdentityGroup | null
  roles: IdentityRole[]
  isPending: boolean
  onClose: () => void
  onSubmit: (payload: GroupFormPayload) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [name, setName] = React.useState(editingGroup?.name ?? "")
  const [description, setDescription] = React.useState(editingGroup?.description ?? "")
  const [isDefault, setIsDefault] = React.useState(editingGroup?.isDefault ?? false)
  const [selectedRoleIds, setSelectedRoleIds] = React.useState<Set<string>>(
    () => new Set(editingGroup?.roleIds ?? [])
  )
  const [error, setError] = React.useState<string | null>(null)

  const toggleRole = (roleId: string, checked: boolean) => {
    setSelectedRoleIds((prev) => {
      const next = new Set(prev)
      if (checked) {
        next.add(roleId)
      } else {
        next.delete(roleId)
      }
      return next
    })
  }

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError(
        _adminOrgT("adminConsole.confirmations.k3c74a59f10", {
          defaultValue: "Group name is required.",
        })
      )
      return
    }
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || null,
        isDefault,
        roleIds: Array.from(selectedRoleIds),
      })
      onClose()
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <form id="identity-group-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field>
        <FieldLabel htmlFor="group-name">
          {_adminOrgT("adminConsole.text.kebb7e14b1c", { defaultValue: "Group name" })}
        </FieldLabel>
        <Input
          id="group-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          placeholder={_adminOrgT("adminConsole.confirmations.k2a41b8c73", {
            defaultValue: "Engineering",
          })}
          disabled={isPending}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="group-description">
          {_adminOrgT("adminConsole.text.k388de6fa3a", { defaultValue: "Description (optional)" })}
        </FieldLabel>
        <Textarea
          id="group-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={_adminOrgT("adminConsole.text.k9545447d05", {
            defaultValue: "Describe this group...",
          })}
          rows={2}
          disabled={isPending}
        />
      </Field>
      <GroupDefaultToggle checked={isDefault} disabled={isPending} onChange={setIsDefault} />
      <GroupRolesSelector
        roles={roles}
        selectedRoleIds={selectedRoleIds}
        isPending={isPending}
        onToggleRole={toggleRole}
      />
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}

export function GroupFormModal({
  open,
  editingGroup,
  roles,
  isPending,
  onOpenChange,
  onSubmit,
}: Readonly<GroupFormModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={
        editingGroup
          ? _adminOrgT("adminConsole.text.kedb57d8eef", { defaultValue: "Edit group" })
          : _adminOrgT("adminUi.identity.groups.createGroup", { defaultValue: "Create group" })
      }
      description={
        editingGroup
          ? _adminOrgT("adminConsole.confirmations.k04f412ab92", {
              defaultValue: "Update group settings and assigned roles.",
            })
          : _adminOrgT("adminConsole.text.kbaa228dc76", {
              defaultValue: "Create a group to manage shared roles and memberships.",
            })
      }
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="identity-group-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editingGroup
              ? _adminOrgT("adminConsole.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("adminUi.identity.groups.createGroup", { defaultValue: "Create group" })}
          </Button>
        </>
      }
    >
      {open && (
        <GroupFormBody
          key={editingGroup?.id ?? "new"}
          editingGroup={editingGroup}
          roles={roles}
          isPending={isPending}
          onClose={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      )}
    </AdminResponsiveModal>
  )
}

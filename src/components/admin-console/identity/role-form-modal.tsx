import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { UpsertRoleCommand } from "@/api/generated/types/UpsertRoleCommand"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export interface RoleFormModalProps {
  open: boolean
  editingRole: IdentityRole | null
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: UpsertRoleCommand) => Promise<unknown>
}

function RoleFormBody({
  editingRole,
  isPending,
  onClose,
  onSubmit,
}: Readonly<{
  editingRole: IdentityRole | null
  isPending: boolean
  onClose: () => void
  onSubmit: (payload: UpsertRoleCommand) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [name, setName] = React.useState(editingRole?.name ?? "")
  const [description, setDescription] = React.useState(editingRole?.description ?? "")
  const [error, setError] = React.useState<string | null>(null)

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError(
        _adminOrgT("adminConsole.confirmations.k35a24b975c", {
          defaultValue: "Role name is required.",
        })
      )
      return
    }
    try {
      await onSubmit({
        id: editingRole?.id,
        name: name.trim(),
        description: description.trim() || null,
      })
      onClose()
    } catch {
      // Handled by mutation toast.
    }
  }

  return (
    <form id="identity-role-form" onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      <Field>
        <FieldLabel htmlFor="role-name">
          {_adminOrgT("adminConsole.text.k4204d81854", { defaultValue: "Role name" })}
        </FieldLabel>
        <Input
          id="role-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          placeholder={_adminOrgT("adminConsole.confirmations.kc756df8931", {
            defaultValue: "Operations Manager",
          })}
          disabled={isPending}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor="role-description">
          {_adminOrgT("adminConsole.text.k388de6fa3a", { defaultValue: "Description (optional)" })}
        </FieldLabel>
        <Textarea
          id="role-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={_adminOrgT("adminConsole.text.k2800caf32b", {
            defaultValue: "Describe what this role can access...",
          })}
          rows={3}
          disabled={isPending}
        />
      </Field>

      {error && <FieldError>{error}</FieldError>}
    </form>
  )
}

export function RoleFormModal({
  open,
  editingRole,
  isPending,
  onOpenChange,
  onSubmit,
}: Readonly<RoleFormModalProps>) {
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
        editingRole
          ? _adminOrgT("adminConsole.text.k61dd63e9c3", { defaultValue: "Edit role" })
          : _adminOrgT("adminUi.identity.roles.createRole", { defaultValue: "Create role" })
      }
      description={
        editingRole
          ? _adminOrgT("adminConsole.confirmations.k55cda315cb", {
              defaultValue: "Update the role name and description.",
            })
          : _adminOrgT("adminConsole.text.ke1d8fd791e", {
              defaultValue: "Create a role to start assigning permissions.",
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
          <Button type="submit" form="identity-role-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editingRole
              ? _adminOrgT("adminConsole.text.k179359b39e", { defaultValue: "Save changes" })
              : _adminOrgT("adminUi.identity.roles.createRole", { defaultValue: "Create role" })}
          </Button>
        </>
      }
    >
      {open && (
        <RoleFormBody
          key={editingRole?.id ?? "new"}
          editingRole={editingRole}
          isPending={isPending}
          onClose={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      )}
    </AdminResponsiveModal>
  )
}

import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { RegisterUserCommand } from "@/api/generated/types/RegisterUserCommand"
import {
  UserCreateFormFields,
  type UserCreateFormState,
} from "@/components/admin-console/identity/user-create-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

const EMPTY_FORM: UserCreateFormState = {
  firstName: "",
  lastName: "",
  userName: "",
  email: "",
  phoneNumber: "",
  password: "",
  confirmPassword: "",
}

function isValidEmail(value: string): boolean {
  const at = value.indexOf("@")
  if (!value || /\s/.test(value) || at <= 0 || at !== value.lastIndexOf("@")) return false
  const dot = value.indexOf(".", at + 2)
  return dot > at + 1 && dot < value.length - 1
}

function validateUserForm(form: UserCreateFormState): string | null {
  if (!form.firstName.trim() || !form.lastName.trim())
    return "First name and last name are required."
  if (!form.userName.trim()) return "Username is required."
  if (!isValidEmail(form.email.trim())) return "Enter a valid email address."
  if (form.password.length < 6) return "Password must be at least 6 characters."
  return form.password === form.confirmPassword ? null : "Passwords do not match."
}

export interface UserCreateModalProps {
  open: boolean
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (payload: RegisterUserCommand) => Promise<void>
}

export function UserCreateModal({
  open,
  isPending,
  onOpenChange,
  onSubmit,
}: Readonly<UserCreateModalProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [form, setForm] = React.useState<UserCreateFormState>(EMPTY_FORM)
  const [error, setError] = React.useState<string | null>(null)

  const handleOpenChange = (next: boolean) => {
    if (isPending) {
      return
    }
    if (!next) {
      setForm(EMPTY_FORM)
      setError(null)
    }
    onOpenChange(next)
  }

  const updateField = (field: keyof UserCreateFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setError(null)
  }

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault()
    const validationError = validateUserForm(form)
    if (validationError) {
      setError(validationError)
      return
    }
    try {
      await onSubmit({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        userName: form.userName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        password: form.password,
        confirmPassword: form.confirmPassword,
      })
      handleOpenChange(false)
    } catch {
      // Error toast is handled by mutation hook.
    }
  }

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={_adminOrgT("adminConsole.text.kbdbcfa0af0", { defaultValue: "Create user" })}
      description={_adminOrgT("adminConsole.text.k7f6b1ec010", {
        defaultValue: "Register a new user account in this tenant.",
      })}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => handleOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="identity-create-user-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {_adminOrgT("adminConsole.text.kbdbcfa0af0", { defaultValue: "Create user" })}
          </Button>
        </>
      }
    >
      <UserCreateFormFields
        form={form}
        isPending={isPending}
        error={error}
        onFieldChange={updateField}
        onSubmit={handleSubmit}
      />
    </AdminResponsiveModal>
  )
}

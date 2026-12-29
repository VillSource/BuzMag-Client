import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import type { RegisterUserCommand } from "@/api/generated/types/RegisterUserCommand"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

interface UserCreateFormState {
  firstName: string
  lastName: string
  userName: string
  email: string
  phoneNumber: string
  password: string
  confirmPassword: string
}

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

function UserPasswordFields({
  form,
  isPending,
  onFieldChange,
}: Readonly<{
  form: UserCreateFormState
  isPending: boolean
  onFieldChange: (field: keyof UserCreateFormState, value: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [showPassword, setShowPassword] = React.useState(false)
  const inputType = showPassword ? "text" : "password"

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="user-password">
          {_adminOrgT("adminConsole.text.k8be3c943b1", { defaultValue: "Password" })}
        </FieldLabel>
        <div className="relative">
          <Input
            id="user-password"
            type={inputType}
            value={form.password}
            onChange={(e) => onFieldChange("password", e.target.value)}
            placeholder={_adminOrgT("adminConsole.text.kc37298a2a0", {
              defaultValue: "Min. 6 characters",
            })}
            className="pr-9"
            disabled={isPending}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </Button>
        </div>
      </Field>
      <Field>
        <FieldLabel htmlFor="user-confirm-password">
          {_adminOrgT("adminConsole.text.k4a7c565d4c", { defaultValue: "Confirm password" })}
        </FieldLabel>
        <Input
          id="user-confirm-password"
          type={inputType}
          value={form.confirmPassword}
          onChange={(e) => onFieldChange("confirmPassword", e.target.value)}
          placeholder={_adminOrgT("adminConsole.text.k366c2415f4", {
            defaultValue: "Repeat password",
          })}
          disabled={isPending}
        />
      </Field>
    </div>
  )
}

function UserCreateFormFields({
  form,
  isPending,
  error,
  onFieldChange,
  onSubmit,
}: Readonly<{
  form: UserCreateFormState
  isPending: boolean
  error: string | null
  onFieldChange: (field: keyof UserCreateFormState, value: string) => void
  onSubmit: (event: React.SyntheticEvent) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <form id="identity-create-user-form" onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="user-first-name">
            {_adminOrgT("adminConsole.text.k7e568a9022", { defaultValue: "First name" })}
          </FieldLabel>
          <Input
            id="user-first-name"
            value={form.firstName}
            onChange={(e) => onFieldChange("firstName", e.target.value)}
            placeholder="Alex"
            disabled={isPending}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="user-last-name">
            {_adminOrgT("adminConsole.text.kadec36a821", { defaultValue: "Last name" })}
          </FieldLabel>
          <Input
            id="user-last-name"
            value={form.lastName}
            onChange={(e) => onFieldChange("lastName", e.target.value)}
            placeholder="Morgan"
            disabled={isPending}
          />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="user-username">
          {_adminOrgT("adminConsole.text.k84c29015de", { defaultValue: "Username" })}
        </FieldLabel>
        <Input
          id="user-username"
          value={form.userName}
          onChange={(e) => onFieldChange("userName", e.target.value)}
          placeholder="alex.morgan"
          disabled={isPending}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="user-email">
          {_adminOrgT("adminConsole.text.k84add5b295", { defaultValue: "Email" })}
        </FieldLabel>
        <Input
          id="user-email"
          type="email"
          value={form.email}
          onChange={(e) => onFieldChange("email", e.target.value)}
          placeholder="alex.morgan@company.com"
          disabled={isPending}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="user-phone">
          {_adminOrgT("adminConsole.text.kb2a28bf9c7", { defaultValue: "Phone number (optional)" })}
        </FieldLabel>
        <Input
          id="user-phone"
          value={form.phoneNumber}
          onChange={(e) => onFieldChange("phoneNumber", e.target.value)}
          placeholder="+1 555 0100"
          disabled={isPending}
        />
      </Field>
      <UserPasswordFields form={form} isPending={isPending} onFieldChange={onFieldChange} />
      {error && <FieldError>{error}</FieldError>}
    </form>
  )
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

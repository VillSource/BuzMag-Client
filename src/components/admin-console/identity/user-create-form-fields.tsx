import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export interface UserCreateFormState {
  firstName: string
  lastName: string
  userName: string
  email: string
  phoneNumber: string
  password: string
  confirmPassword: string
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
            aria-label={
              showPassword
                ? _adminOrgT("adminUi.identity.users.form.hidePassword")
                : _adminOrgT("adminUi.identity.users.form.showPassword")
            }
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

export function UserCreateFormFields({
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
            placeholder={_adminOrgT("adminUi.identity.users.form.firstNamePlaceholder")}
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
            placeholder={_adminOrgT("adminUi.identity.users.form.lastNamePlaceholder")}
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
          placeholder={_adminOrgT("adminUi.identity.users.form.usernamePlaceholder")}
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
          placeholder={_adminOrgT("adminUi.identity.users.form.emailPlaceholder")}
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

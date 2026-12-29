import { translateAdminOrgLabel } from "@/components/admin-console/shared/admin-org-labels"
import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, SlidersHorizontalIcon, XIcon } from "lucide-react"
import { AdminSearchInput } from "@/components/admin-console/shared/admin-search-bar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Field, FieldLabel } from "@/components/ui/field"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { useIsMobile } from "@/hooks/use-mobile"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export type UserStatusFilter = "all" | "active" | "inactive"
export type UserEmailFilter = "all" | "verified" | "unverified"

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

const EMAIL_FILTER_OPTIONS = [
  { value: "all", label: "All email" },
  { value: "verified", label: "Verified" },
  { value: "unverified", label: "Unverified" },
]

export interface UsersToolbarProps {
  search: string
  statusFilter: UserStatusFilter
  emailFilter: UserEmailFilter
  roleId: string
  roles: IdentityRole[]
  onSearchChange: (value: string) => void
  onStatusChange: (value: UserStatusFilter) => void
  onEmailChange: (value: UserEmailFilter) => void
  onRoleChange: (value: string) => void
  onResetFilters: () => void
  onOpenCreate: () => void
}

function FilterSelects({
  statusFilter,
  emailFilter,
  roleId,
  roles,
  fullWidth,
  onStatusChange,
  onEmailChange,
  onRoleChange,
}: Readonly<{
  statusFilter: UserStatusFilter
  emailFilter: UserEmailFilter
  roleId: string
  roles: IdentityRole[]
  fullWidth?: boolean
  onStatusChange: (value: UserStatusFilter) => void
  onEmailChange: (value: UserEmailFilter) => void
  onRoleChange: (value: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const triggerClass = fullWidth ? "w-full" : undefined
  const roleOptions = [
    { value: "all", label: translateAdminOrgLabel(_adminOrgT, "All roles") },
    ...roles.map((role) => ({ value: role.id, label: role.name })),
  ]

  return (
    <>
      <LabeledSelect
        value={statusFilter}
        options={STATUS_FILTER_OPTIONS.map((option) => ({
          value: option.value,
          label: translateAdminOrgLabel(_adminOrgT, option.label),
        }))}
        ariaLabel={translateAdminOrgLabel(_adminOrgT, "Account status")}
        className={triggerClass ?? "w-32"}
        onValueChange={(v) => onStatusChange((v ?? "all") as UserStatusFilter)}
      />
      <LabeledSelect
        value={emailFilter}
        options={EMAIL_FILTER_OPTIONS.map((option) => ({
          value: option.value,
          label: translateAdminOrgLabel(_adminOrgT, option.label),
        }))}
        ariaLabel={translateAdminOrgLabel(_adminOrgT, "Email verification")}
        className={triggerClass ?? "w-34"}
        onValueChange={(v) => onEmailChange((v ?? "all") as UserEmailFilter)}
      />
      <LabeledSelect
        value={roleId}
        options={roleOptions}
        ariaLabel={translateAdminOrgLabel(_adminOrgT, "Role")}
        placeholder={_adminOrgT("adminConsole.text.k0caca0d6c5", { defaultValue: "All roles" })}
        className={triggerClass ?? "w-40"}
        onValueChange={(v) => onRoleChange(v ?? "all")}
      />
    </>
  )
}

function MobileUsersFilterDrawer({
  open,
  activeCount,
  props,
  onOpenChange,
}: Readonly<{
  open: boolean
  activeCount: number
  props: UsersToolbarProps
  onOpenChange: (open: boolean) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Drawer open={open} onOpenChange={onOpenChange} swipeDirection="down" showSwipeHandle>
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle>
            {_adminOrgT("adminConsole.text.k8cfc14a859", { defaultValue: "Filter users" })}
          </DrawerTitle>
        </DrawerHeader>
        <div className="flex flex-col gap-3.5 p-4">
          <Field>
            <FieldLabel>
              {_adminOrgT("adminConsole.text.k8dd86c6d6c", { defaultValue: "Account status" })}
            </FieldLabel>
            <FilterSelects
              statusFilter={props.statusFilter}
              emailFilter={props.emailFilter}
              roleId={props.roleId}
              roles={props.roles}
              fullWidth
              onStatusChange={props.onStatusChange}
              onEmailChange={props.onEmailChange}
              onRoleChange={props.onRoleChange}
            />
          </Field>
        </div>
        <DrawerFooter className="flex-row gap-2 border-t pt-3">
          {activeCount > 0 && (
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => {
                props.onResetFilters()
                onOpenChange(false)
              }}
            >
              {_adminOrgT("adminConsole.text.k44c57abd88", { defaultValue: "Reset" })}
            </Button>
          )}
          <Button type="button" className="flex-1" onClick={() => onOpenChange(false)}>
            {_adminOrgT("adminConsole.text.ke9b450d14b", { defaultValue: "Done" })}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export function UsersToolbar(props: Readonly<UsersToolbarProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  const [filterDrawerOpen, setFilterDrawerOpen] = React.useState(false)

  const activeFilterCount =
    (props.statusFilter !== "all" ? 1 : 0) +
    (props.emailFilter !== "all" ? 1 : 0) +
    (props.roleId !== "all" ? 1 : 0)

  if (isMobile) {
    return (
      <>
        <div className="flex items-center gap-2 border-b px-3 py-2.5">
          <AdminSearchInput
            value={props.search}
            placeholder={_adminOrgT("adminConsole.text.k8cdc4c0930", {
              defaultValue: "Search users...",
            })}
            onChange={props.onSearchChange}
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant={activeFilterCount > 0 ? "secondary" : "outline"}
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.k8cfc14a859", {
              defaultValue: "Filter users",
            })}
            className="relative shrink-0"
            onClick={() => setFilterDrawerOpen(true)}
          >
            <SlidersHorizontalIcon />
            {activeFilterCount > 0 && (
              <Badge className="pointer-events-none absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 text-[10px]">
                {activeFilterCount}
              </Badge>
            )}
          </Button>
          <Button
            type="button"
            size="icon"
            aria-label={_adminOrgT("adminConsole.text.kf347a8ddd2", { defaultValue: "Add user" })}
            className="shrink-0"
            onClick={props.onOpenCreate}
          >
            <PlusIcon />
          </Button>
        </div>
        <MobileUsersFilterDrawer
          open={filterDrawerOpen}
          activeCount={activeFilterCount}
          props={props}
          onOpenChange={setFilterDrawerOpen}
        />
      </>
    )
  }

  const hasAnyFilter = props.search.trim().length > 0 || activeFilterCount > 0

  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-6 py-2.5">
      <AdminSearchInput
        value={props.search}
        placeholder={_adminOrgT("adminConsole.text.ke7ec8ce8ef", {
          defaultValue: "Search name, username, or email...",
        })}
        onChange={props.onSearchChange}
        className="min-w-52 flex-1 sm:max-w-xs"
      />
      <FilterSelects
        statusFilter={props.statusFilter}
        emailFilter={props.emailFilter}
        roleId={props.roleId}
        roles={props.roles}
        onStatusChange={props.onStatusChange}
        onEmailChange={props.onEmailChange}
        onRoleChange={props.onRoleChange}
      />
      {hasAnyFilter && (
        <Button variant="ghost" size="sm" onClick={props.onResetFilters}>
          <XIcon />
          {_adminOrgT("adminConsole.text.k719ea396ad", { defaultValue: "Clear" })}
        </Button>
      )}
    </div>
  )
}

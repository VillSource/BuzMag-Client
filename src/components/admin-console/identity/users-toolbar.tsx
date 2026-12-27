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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useIsMobile } from "@/hooks/use-mobile"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"

export type UserStatusFilter = "all" | "active" | "inactive"
export type UserEmailFilter = "all" | "verified" | "unverified"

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
  const triggerClass = fullWidth ? "w-full" : undefined

  return (
    <>
      <Select
        value={statusFilter}
        onValueChange={(v) =>
          onStatusChange((v ?? "all") as "all" | "active" | "inactive")
        }
      >
        <SelectTrigger className={triggerClass ?? "w-32"}>
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All status</SelectItem>
          <SelectItem value="active">Active</SelectItem>
          <SelectItem value="inactive">Inactive</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={emailFilter}
        onValueChange={(v) =>
          onEmailChange((v ?? "all") as "all" | "verified" | "unverified")
        }
      >
        <SelectTrigger className={triggerClass ?? "w-34"}>
          <SelectValue placeholder="Email" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All email</SelectItem>
          <SelectItem value="verified">Verified</SelectItem>
          <SelectItem value="unverified">Unverified</SelectItem>
        </SelectContent>
      </Select>

      <Select value={roleId} onValueChange={(v) => onRoleChange(v ?? "all")}>
        <SelectTrigger className={triggerClass ?? "w-40"}>
          <SelectValue placeholder="All roles" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All roles</SelectItem>
          {roles.map((role) => (
            <SelectItem key={role.id} value={role.id}>
              {role.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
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
  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle>Filter users</DrawerTitle>
        </DrawerHeader>
        <div className="flex flex-col gap-3.5 p-4">
          <Field>
            <FieldLabel>Account status</FieldLabel>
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
              Reset
            </Button>
          )}
          <Button
            type="button"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            Done
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

export function UsersToolbar(props: Readonly<UsersToolbarProps>) {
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
            placeholder="Search users..."
            onChange={props.onSearchChange}
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant={activeFilterCount > 0 ? "secondary" : "outline"}
            size="icon"
            aria-label="Filter users"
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
            aria-label="Add user"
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
        placeholder="Search name, username, or email..."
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
          Clear
        </Button>
      )}
    </div>
  )
}

import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { MoreHorizontalIcon, PencilIcon, Trash2Icon, UsersIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"

export interface GroupsMobileListProps {
  groups: IdentityGroup[]
  onSelectGroup: (group: IdentityGroup) => void
  onEditGroup: (group: IdentityGroup) => void
  onRequestDelete: (group: IdentityGroup) => void
}

function MobileGroupActionsDrawer({
  group,
  onClose,
  onSelectGroup,
  onEditGroup,
  onRequestDelete,
}: Readonly<{
  group: IdentityGroup | null
  onClose: () => void
  onSelectGroup: (group: IdentityGroup) => void
  onEditGroup: (group: IdentityGroup) => void
  onRequestDelete: (group: IdentityGroup) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Drawer
      open={Boolean(group)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      swipeDirection="down"
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader className="border-b pb-3 text-left group-data-[swipe-axis=y]/drawer-popup:text-left">
          <DrawerTitle className="truncate">{group?.name}</DrawerTitle>
        </DrawerHeader>
        {group && (
          <div className="flex flex-col gap-1 p-3">
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onSelectGroup(group)
              }}
            >
              <UsersIcon />
              {_adminOrgT("adminConsole.text.k0331250c29", { defaultValue: "Manage members" })}
            </Button>
            <Button
              variant="ghost"
              className="justify-start"
              onClick={() => {
                onClose()
                onEditGroup(group)
              }}
            >
              <PencilIcon />
              {_adminOrgT("adminConsole.text.kedb57d8eef", { defaultValue: "Edit group" })}
            </Button>
            {!group.isSystemGroup && (
              <Button
                variant="ghost"
                className="justify-start text-destructive hover:text-destructive"
                onClick={() => {
                  onClose()
                  onRequestDelete(group)
                }}
              >
                <Trash2Icon />
                {_adminOrgT("adminConsole.text.kb6f15b2f40", { defaultValue: "Delete group" })}
              </Button>
            )}
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}

export function GroupsMobileList({
  groups,
  onSelectGroup,
  onEditGroup,
  onRequestDelete,
}: Readonly<GroupsMobileListProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const [menuGroup, setMenuGroup] = React.useState<IdentityGroup | null>(null)

  return (
    <>
      <div className="flex flex-col divide-y">
        {groups.map((group) => (
          <div
            key={group.id}
            className="flex items-center justify-between gap-3 px-4 py-3 active:bg-muted/50"
          >
            <button
              type="button"
              onClick={() => onSelectGroup(group)}
              className="flex min-w-0 flex-1 cursor-pointer flex-col gap-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium">{group.name}</span>
                {group.isDefault && (
                  <Badge variant="secondary">
                    {_adminOrgT("adminConsole.text.k808d7dca8a", { defaultValue: "Default" })}
                  </Badge>
                )}
              </div>
              <span className="truncate text-xs text-muted-foreground">
                {group.description ||
                  _adminOrgT("adminUi.identity.groups.memberCount", { count: group.memberCount })}
              </span>
            </button>
            <div className="flex shrink-0 items-center gap-1.5">
              <Badge variant="outline" className="tabular-nums">
                {group.memberCount}
              </Badge>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={_adminOrgT("adminUi.shared.actions.actionsFor", { name: group.name })}
                onClick={(e) => {
                  e.stopPropagation()
                  setMenuGroup(group)
                }}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <MobileGroupActionsDrawer
        group={menuGroup}
        onClose={() => setMenuGroup(null)}
        onSelectGroup={onSelectGroup}
        onEditGroup={onEditGroup}
        onRequestDelete={onRequestDelete}
      />
    </>
  )
}

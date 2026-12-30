import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PencilIcon, UserMinusIcon } from "lucide-react"
import { GroupAddMembersTab } from "@/components/admin-console/identity/group-add-members-tab"
import { AdminPanelError } from "@/components/admin-console/shared/admin-list-states"
import { AdminResponsivePanel } from "@/components/admin-console/shared/admin-responsive-panel"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useIdentityGroupDetail } from "@/hooks/use-identity-groups"
import type { IdentityGroup, IdentityGroupMember } from "@/lib/identity/identity-api-parsers"

export interface GroupMembersPanelProps {
  group: IdentityGroup | null
  isAddingMembers: boolean
  isRemovingMember: boolean
  onOpenChange: (open: boolean) => void
  onEditGroup: (group: IdentityGroup) => void
  onAddMembers: (groupId: string, userIds: string[]) => Promise<unknown>
  onRemoveMember: (groupId: string, userId: string) => Promise<unknown>
}

function GroupMembersList({
  members,
  isLoading,
  isError,
  isRemoving,
  onRetry,
  onRemove,
}: Readonly<{
  members: IdentityGroupMember[]
  isLoading: boolean
  isError: boolean
  isRemoving: boolean
  onRetry: () => void
  onRemove: (userId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (isLoading) {
    return (
      <div className="flex flex-col divide-y px-4">
        {["m1", "m2", "m3", "m4"].map((key) => (
          <div key={key} className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Skeleton className="size-7 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-3 w-44 max-w-full" />
              </div>
            </div>
            <Skeleton className="size-8 shrink-0 rounded-md" />
          </div>
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <AdminPanelError
        message={_adminOrgT("adminUi.identity.groups.errors.loadMembers")}
        onRetry={onRetry}
      />
    )
  }

  if (members.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("adminConsole.text.k337e8c40b5", {
          defaultValue: "No members in this group yet. Switch to Add members to invite users.",
        })}
      </p>
    )
  }

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col divide-y px-4">
        {members.map((member) => (
          <div key={member.userId} className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar size="sm">
                <AvatarFallback>{member.initials}</AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">{member.fullName}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {member.email || `@${member.userName}`}
                </span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={isRemoving}
              aria-label={_adminOrgT("adminUi.identity.groups.members.removeAria", {
                name: member.fullName,
              })}
              onClick={() => onRemove(member.userId)}
            >
              <UserMinusIcon className="text-muted-foreground" />
            </Button>
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}

function GroupPanelContent({
  group,
  isAddingMembers,
  isRemovingMember,
  onEditGroup,
  onAddMembers,
  onRemoveMember,
}: Readonly<{
  group: IdentityGroup
  isAddingMembers: boolean
  isRemovingMember: boolean
  onEditGroup: (group: IdentityGroup) => void
  onAddMembers: (groupId: string, userIds: string[]) => Promise<unknown>
  onRemoveMember: (groupId: string, userId: string) => Promise<unknown>
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const detail = useIdentityGroupDetail(group.id)
  const resolved = detail.group ?? group
  const existingIds = React.useMemo(
    () => new Set(detail.members.map((m) => m.userId)),
    [detail.members]
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-2 border-b p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {resolved.isDefault && (
            <Badge>
              {_adminOrgT("adminConsole.text.k808d7dca8a", { defaultValue: "Default" })}
            </Badge>
          )}
          {resolved.isSystemGroup && (
            <Badge variant="secondary">{_adminOrgT("adminUi.shared.badges.system")}</Badge>
          )}
          {resolved.roleNames.map((roleName) => (
            <Badge key={roleName} variant="outline">
              {roleName}
            </Badge>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => onEditGroup(resolved)}>
          <PencilIcon />
          {_adminOrgT("adminConsole.text.k5301648dcf", { defaultValue: "Edit" })}
        </Button>
      </div>

      <Tabs defaultValue="members" className="flex min-h-0 flex-1 flex-col gap-0">
        <div className="border-b px-4 py-2">
          <TabsList>
            <TabsTrigger value="members">
              {_adminOrgT("adminUi.identity.groups.members.tabCount", {
                count: detail.members.length,
              })}
            </TabsTrigger>
            <TabsTrigger value="add">
              {_adminOrgT("adminConsole.text.kb51503271b", { defaultValue: "Add members" })}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="members" className="flex min-h-0 flex-1 flex-col">
          <GroupMembersList
            members={detail.members}
            isLoading={detail.isLoadingMembers}
            isError={detail.isMembersError}
            isRemoving={isRemovingMember}
            onRetry={detail.refetchMembers}
            onRemove={(userId) => void onRemoveMember(resolved.id, userId)}
          />
        </TabsContent>

        <TabsContent value="add" className="flex min-h-0 flex-1 flex-col">
          <GroupAddMembersTab
            groupId={resolved.id}
            existingMemberIds={existingIds}
            isAdding={isAddingMembers}
            onAddMembers={onAddMembers}
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function GroupMembersPanel({
  group,
  isAddingMembers,
  isRemovingMember,
  onOpenChange,
  onEditGroup,
  onAddMembers,
  onRemoveMember,
}: Readonly<GroupMembersPanelProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <AdminResponsivePanel
      open={Boolean(group)}
      onOpenChange={onOpenChange}
      title={group?.name ?? _adminOrgT("adminUi.identity.groups.detail.fallbackTitle")}
      description={
        group?.description || _adminOrgT("adminUi.identity.groups.detail.fallbackDescription")
      }
    >
      {group && (
        <GroupPanelContent
          key={group.id}
          group={group}
          isAddingMembers={isAddingMembers}
          isRemovingMember={isRemovingMember}
          onEditGroup={onEditGroup}
          onAddMembers={onAddMembers}
          onRemoveMember={onRemoveMember}
        />
      )}
    </AdminResponsivePanel>
  )
}

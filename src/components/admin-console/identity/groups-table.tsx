import {
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react"
import { GroupsMobileList } from "@/components/admin-console/identity/groups-mobile-list"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"

export interface GroupsTableProps {
  groups: IdentityGroup[]
  onSelectGroup: (group: IdentityGroup) => void
  onEditGroup: (group: IdentityGroup) => void
  onRequestDelete: (group: IdentityGroup) => void
}

function DesktopGroupMenu({
  group,
  onSelectGroup,
  onEditGroup,
  onRequestDelete,
}: Readonly<{
  group: IdentityGroup
  onSelectGroup: (group: IdentityGroup) => void
  onEditGroup: (group: IdentityGroup) => void
  onRequestDelete: (group: IdentityGroup) => void
}>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${group.name}`}
            onClick={(e) => e.stopPropagation()}
          />
        }
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onClick={() => onSelectGroup(group)}>
          <UsersIcon />
          Manage members
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEditGroup(group)}>
          <PencilIcon />
          Edit group
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={group.isSystemGroup}
          onClick={() => onRequestDelete(group)}
        >
          <Trash2Icon />
          Delete group
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function GroupRolesCell({ roleNames }: Readonly<{ roleNames: string[] }>) {
  if (roleNames.length === 0) {
    return <span className="text-muted-foreground">—</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {roleNames.slice(0, 3).map((roleName) => (
        <Badge key={roleName} variant="outline">
          {roleName}
        </Badge>
      ))}
      {roleNames.length > 3 && (
        <Badge variant="secondary">+{roleNames.length - 3}</Badge>
      )}
    </div>
  )
}

export function GroupsTable(props: Readonly<GroupsTableProps>) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return <GroupsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Group</TableHead>
          <TableHead>Roles</TableHead>
          <TableHead>Members</TableHead>
          <TableHead className="w-14 pr-6 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.groups.map((group) => (
          <TableRow
            key={group.id}
            onClick={() => props.onSelectGroup(group)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium">{group.name}</span>
                  {group.isDefault && <Badge variant="secondary">Default</Badge>}
                  {group.isSystemGroup && <Badge variant="outline">System</Badge>}
                </div>
                {group.description && (
                  <span className="max-w-md truncate text-xs text-muted-foreground">
                    {group.description}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <GroupRolesCell roleNames={group.roleNames} />
            </TableCell>
            <TableCell>
              <Badge variant="secondary" className="tabular-nums">
                {group.memberCount} members
              </Badge>
            </TableCell>
            <TableCell className="pr-6 text-right">
              <DesktopGroupMenu
                group={group}
                onSelectGroup={props.onSelectGroup}
                onEditGroup={props.onEditGroup}
                onRequestDelete={props.onRequestDelete}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

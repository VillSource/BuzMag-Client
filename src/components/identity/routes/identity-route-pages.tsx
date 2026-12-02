import { GroupsWorkspace } from "@/components/identity/groups-workspace"
import { RolesWorkspace } from "@/components/identity/roles-workspace"
import { SessionsWorkspace } from "@/components/identity/sessions-workspace"
import { UsersWorkspace } from "@/components/identity/users-workspace"

export function AdminUsersRoute() {
  return <UsersWorkspace />
}

export function AdminRolesRoute() {
  return <RolesWorkspace />
}

export function AdminGroupsRoute() {
  return <GroupsWorkspace />
}

export function AdminSessionsRoute() {
  return <SessionsWorkspace />
}

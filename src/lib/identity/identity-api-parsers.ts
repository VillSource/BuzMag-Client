import type { GroupDto } from "@/api/generated/types/GroupDto"
import type { GroupMemberDto } from "@/api/generated/types/GroupMemberDto"
import type { PagedResponseOfRoleDto } from "@/api/generated/types/PagedResponseOfRoleDto"
import type { PagedResponseOfUserDto } from "@/api/generated/types/PagedResponseOfUserDto"
import type { RoleDto } from "@/api/generated/types/RoleDto"
import type { UserDto } from "@/api/generated/types/UserDto"
import type { UserRoleDto } from "@/api/generated/types/UserRoleDto"
import i18n from "@/lib/i18n"

export {
  formatIdentityError,
  groupPermissionsByResource,
  type PermissionResourceGroup,
} from "@/lib/identity/identity-helpers"

export interface IdentityUser {
  id: string
  userName: string
  firstName: string
  lastName: string
  fullName: string
  initials: string
  email: string
  isActive: boolean
  emailConfirmed: boolean
  phoneNumber: string | null
  imageUrl: string | null
  twoFactorEnabled: boolean
}

export interface IdentityRole {
  id: string
  name: string
  description: string
  permissions: string[]
}

export interface IdentityGroup {
  id: string
  name: string
  description: string
  isDefault: boolean
  isSystemGroup: boolean
  memberCount: number
  roleIds: string[]
  roleNames: string[]
  createdAt: string
}

export interface IdentityGroupMember {
  userId: string
  userName: string
  email: string
  fullName: string
  initials: string
  addedAt: string
}

export interface IdentityPagedResult<T> {
  items: T[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : fallback
  }
  return fallback
}

function cleanString(value: string | null | undefined, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback
}

export function buildInitials(firstName: string, lastName: string, fallbackText: string): string {
  const combined = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
  if (combined.length > 0) {
    return combined
  }
  const clean = fallbackText.replace(/[^a-zA-Z0-9]/g, "")
  return (clean.slice(0, 2) || "?").toUpperCase()
}

export function normalizeUser(dto: UserDto): IdentityUser {
  const firstName = cleanString(dto.firstName)
  const lastName = cleanString(dto.lastName)
  const userName = cleanString(dto.userName)
  const email = cleanString(dto.email)
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    userName ||
    email ||
    i18n.t("adminUi.identity.common.unnamedUser")

  return {
    id: cleanString(dto.id),
    userName,
    firstName,
    lastName,
    fullName,
    initials: buildInitials(firstName, lastName, userName || email),
    email,
    isActive: Boolean(dto.isActive),
    emailConfirmed: Boolean(dto.emailConfirmed),
    phoneNumber: cleanString(dto.phoneNumber) || null,
    imageUrl: cleanString(dto.imageUrl) || null,
    twoFactorEnabled: Boolean(dto.twoFactorEnabled),
  }
}

export function normalizeRole(dto: RoleDto): IdentityRole {
  return {
    id: cleanString(dto.id),
    name: cleanString(dto.name, i18n.t("adminUi.identity.common.unnamedRole")),
    description: cleanString(dto.description),
    permissions: Array.isArray(dto.permissions)
      ? dto.permissions.map((permission) => cleanString(permission)).filter(Boolean)
      : [],
  }
}

export function normalizeGroup(dto: GroupDto): IdentityGroup {
  return {
    id: cleanString(dto.id),
    name: cleanString(dto.name, i18n.t("adminUi.identity.common.unnamedGroup")),
    description: cleanString(dto.description),
    isDefault: Boolean(dto.isDefault),
    isSystemGroup: Boolean(dto.isSystemGroup),
    memberCount: Math.max(0, toNumber(dto.memberCount)),
    roleIds: Array.isArray(dto.roleIds) ? dto.roleIds : [],
    roleNames: Array.isArray(dto.roleNames) ? dto.roleNames : [],
    createdAt: cleanString(dto.createdAt),
  }
}

export function normalizeGroupMember(dto: GroupMemberDto): IdentityGroupMember {
  const firstName = cleanString(dto.firstName)
  const lastName = cleanString(dto.lastName)
  const userName = cleanString(dto.userName)
  const email = cleanString(dto.email)
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") ||
    userName ||
    email ||
    i18n.t("adminUi.identity.common.unknownUser")

  return {
    userId: cleanString(dto.userId),
    userName,
    email,
    fullName,
    initials: buildInitials(firstName, lastName, userName || email),
    addedAt: cleanString(dto.addedAt),
  }
}

interface RawPagedLike<TRaw> {
  items?: TRaw[]
  pageNumber?: number | string
  pageSize?: number | string
  totalCount?: number | string
  totalPages?: number | string
  hasNext?: boolean
  hasPrevious?: boolean
}

function resolveHasFlag(flag: boolean | undefined, computed: boolean): boolean {
  return typeof flag === "boolean" ? flag : computed
}

export function parsePagedResponse<TRaw, TItem extends { id: string }>(
  raw: RawPagedLike<TRaw> | undefined,
  normalize: (item: TRaw) => TItem,
  fallbackPage: number,
  fallbackPageSize: number
): IdentityPagedResult<TItem> {
  const sourceItems = raw?.items ?? []
  const items = sourceItems.map(normalize).filter((item) => item.id.length > 0)
  const pageNumber = Math.max(1, Math.trunc(toNumber(raw?.pageNumber, fallbackPage)))
  const pageSize = Math.max(1, Math.trunc(toNumber(raw?.pageSize, fallbackPageSize)))
  const totalCount = Math.max(0, Math.trunc(toNumber(raw?.totalCount, items.length)))
  const totalPages = Math.max(
    1,
    Math.trunc(toNumber(raw?.totalPages, Math.ceil(totalCount / pageSize)))
  )
  return {
    items,
    pageNumber,
    pageSize,
    totalCount,
    totalPages,
    hasNext: resolveHasFlag(raw?.hasNext, pageNumber < totalPages),
    hasPrevious: resolveHasFlag(raw?.hasPrevious, pageNumber > 1),
  }
}

export function parsePagedUsers(
  raw: PagedResponseOfUserDto | undefined,
  fallbackPage = 1,
  fallbackPageSize = 10
): IdentityPagedResult<IdentityUser> {
  return parsePagedResponse(raw, normalizeUser, fallbackPage, fallbackPageSize)
}

export function parsePagedRoles(
  raw: PagedResponseOfRoleDto | undefined,
  fallbackPage = 1,
  fallbackPageSize = 10
): IdentityPagedResult<IdentityRole> {
  return parsePagedResponse(raw, normalizeRole, fallbackPage, fallbackPageSize)
}

export function normalizeUserRoles(roles: UserRoleDto[] | undefined): UserRoleDto[] {
  return (roles ?? []).filter((role) => Boolean(role.roleId || role.roleName))
}

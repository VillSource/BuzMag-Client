import i18n from "@/lib/i18n"
import type { UserProfile } from "@/adapters/types"
import type { UserDto } from "@/api/generated/types/UserDto"
import type { ProfileIdentityData } from "@/lib/profile/profile-types"

function pickTrimmed(...values: unknown[]): string {
  for (const value of values) {
    const trimmed = typeof value === "string" ? value.trim() : ""
    if (trimmed) {
      return trimmed
    }
  }
  return ""
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "U"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts.at(-1)?.[0] ?? ""}`.toUpperCase()
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return { firstName: "", lastName: "" }
  }
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" }
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  }
}

function resolveNames(apiUser: UserDto | undefined, fallback: UserProfile | null) {
  const fallbackNames = splitFullName(fallback?.name ?? "")
  const firstName = pickTrimmed(apiUser?.firstName, fallbackNames.firstName)
  const lastName = pickTrimmed(apiUser?.lastName, fallbackNames.lastName)
  const combinedName = [firstName, lastName].filter(Boolean).join(" ").trim()
  const fullName = pickTrimmed(combinedName, apiUser?.userName, fallback?.name, "Workspace User")
  const initials = pickTrimmed(fallback?.initials, computeInitials(fullName))
  return { firstName, lastName, fullName, initials }
}

function resolveAccountFlags(apiUser: UserDto | undefined) {
  return {
    isActive: apiUser?.isActive ?? true,
    emailConfirmed: apiUser?.emailConfirmed ?? false,
    twoFactorEnabled: apiUser?.twoFactorEnabled ?? false,
  }
}

function resolveContact(apiUser: UserDto | undefined, fallback: UserProfile | null) {
  const email = pickTrimmed(apiUser?.email, fallback?.email)
  const emailPrefix = email ? email.split("@")[0] : "user"
  return {
    email,
    userName: pickTrimmed(apiUser?.userName, emailPrefix),
    phoneNumber: pickTrimmed(apiUser?.phoneNumber),
    imageUrl: pickTrimmed(apiUser?.imageUrl, fallback?.avatarUrl) || null,
  }
}

export function normalizeProfileIdentity(
  apiUser: UserDto | undefined,
  fallback: UserProfile | null
): ProfileIdentityData {
  const names = resolveNames(apiUser, fallback)
  const flags = resolveAccountFlags(apiUser)
  const contact = resolveContact(apiUser, fallback)

  return {
    id: pickTrimmed(apiUser?.id, fallback?.id),
    userName: contact.userName,
    firstName: names.firstName,
    lastName: names.lastName,
    fullName: names.fullName,
    initials: names.initials,
    email: contact.email,
    phoneNumber: contact.phoneNumber,
    imageUrl: contact.imageUrl,
    isActive: flags.isActive,
    emailConfirmed: flags.emailConfirmed,
    twoFactorEnabled: flags.twoFactorEnabled,
    roleLabel: pickTrimmed(fallback?.role, "Workspace Member"),
  }
}

export function formatProfileDateTime(value?: string | null): string {
  if (!value) {
    return "—"
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(
    i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    }
  ).format(date)
}

export function formatProfileDate(value?: string | null): string {
  if (!value) {
    return "—"
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(
    i18n.resolvedLanguage === "th" ? "th-TH-u-ca-gregory" : undefined,
    {
      dateStyle: "medium",
    }
  ).format(date)
}

export function formatProfileError(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null) {
    const maybeErr = error as {
      message?: string
      detail?: string
      title?: string
    }
    return pickTrimmed(maybeErr.detail, maybeErr.message, maybeErr.title, fallback)
  }
  return fallback
}

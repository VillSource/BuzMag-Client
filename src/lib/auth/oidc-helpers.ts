import type { User } from "oidc-client-ts"
import type { UserProfile } from "@/adapters/types"
import { isSafeRootRelativeUrl } from "@/lib/safe-url"
import i18n from "@/lib/i18n"

const RETURN_TO_STORAGE_KEY = "buzmag.oidc.returnTo"
const REDIRECT_LOOP_STORAGE_KEY = "buzmag.oidc.redirectAttempts"
const REDIRECT_LOOP_WINDOW_MS = 15_000
const MAX_AUTO_REDIRECTS_IN_WINDOW = 2
const OIDC_CALLBACK_PARAMS = [
  "code",
  "state",
  "session_state",
  "iss",
  "error",
  "error_description",
  "error_uri",
] as const

export interface OidcRedirectState {
  returnTo?: string
}

export function hasAuthCallbackParams(search: string): boolean {
  const params = new URLSearchParams(search)
  if (params.get("error")?.trim()) {
    return true
  }
  return params.has("code") && params.has("state")
}

export function getAuthCallbackError(search: string): string | null {
  const params = new URLSearchParams(search)
  const error = params.get("error")?.trim()
  if (!error) {
    return null
  }
  const description = params.get("error_description")?.trim()
  return description ? `${error}: ${description}` : error
}

export function recordAutoRedirectAttempt(): boolean {
  try {
    const now = Date.now()
    const raw = window.sessionStorage.getItem(REDIRECT_LOOP_STORAGE_KEY)
    const previous = raw ? (JSON.parse(raw) as unknown) : []
    const recent = Array.isArray(previous)
      ? previous.filter(
          (ts): ts is number =>
            typeof ts === "number" && ts <= now && now - ts < REDIRECT_LOOP_WINDOW_MS
        )
      : []
    if (recent.length >= MAX_AUTO_REDIRECTS_IN_WINDOW) {
      return false
    }
    window.sessionStorage.setItem(REDIRECT_LOOP_STORAGE_KEY, JSON.stringify([...recent, now]))
    return true
  } catch {
    return true
  }
}

export function clearAutoRedirectAttempts(): void {
  try {
    window.sessionStorage.removeItem(REDIRECT_LOOP_STORAGE_KEY)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function stripAuthCallbackParams(urlPath: string): string {
  try {
    const parsed = new URL(urlPath, window.location.origin)
    for (const key of OIDC_CALLBACK_PARAMS) {
      parsed.searchParams.delete(key)
    }
    const query = parsed.searchParams.toString()
    const search = query ? `?${query}` : ""
    return `${parsed.pathname}${search}${parsed.hash}`
  } catch {
    return "/"
  }
}

export function isSafeReturnTo(value: unknown): value is string {
  if (typeof value !== "string") {
    return false
  }
  return isSafeRootRelativeUrl(value.trim())
}

export function sanitizeReturnTo(value: unknown): string {
  if (!isSafeReturnTo(value)) {
    return "/"
  }
  const cleaned = stripAuthCallbackParams(value.trim())
  return isSafeReturnTo(cleaned) ? cleaned : "/"
}

export function getCurrentReturnTo(): string {
  const raw = `${window.location.pathname}${window.location.search}${window.location.hash}`
  return sanitizeReturnTo(raw)
}

export function savePendingReturnTo(returnTo: string): void {
  try {
    window.sessionStorage.setItem(RETURN_TO_STORAGE_KEY, sanitizeReturnTo(returnTo))
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function consumePendingReturnTo(): string | null {
  try {
    const stored = window.sessionStorage.getItem(RETURN_TO_STORAGE_KEY)
    window.sessionStorage.removeItem(RETURN_TO_STORAGE_KEY)
    return stored ? sanitizeReturnTo(stored) : null
  } catch {
    return null
  }
}

export function extractReturnToFromUser(user: User | null): string {
  const state = user?.state as OidcRedirectState | undefined
  const fallback = consumePendingReturnTo()
  if (state && isSafeReturnTo(state.returnTo)) {
    return sanitizeReturnTo(state.returnTo)
  }
  return fallback ?? "/"
}

function getClaimString(
  profile: Record<string, unknown>,
  keys: readonly string[]
): string | undefined {
  for (const key of keys) {
    const value = profile[key]
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim()
    }
  }
  return undefined
}

function extractRoleLabel(profile: Record<string, unknown>): string {
  const rawRole = profile.role ?? profile.roles
  if (typeof rawRole === "string" && rawRole.trim().length > 0) {
    return rawRole.trim()
  }
  if (Array.isArray(rawRole)) {
    const roles = rawRole
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim())
    if (roles.length > 0) {
      return roles.join(", ")
    }
  }
  return i18n.t("coreUi.auth.defaultRole")
}

function computeInitials(name: string): string {
  const parts = name
    .split(/[\s._-]+/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) {
    return "U"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts.at(-1)?.[0] ?? ""}`.toUpperCase()
}

export function mapOidcUserToProfile(user: User): UserProfile {
  const profile = user.profile as Record<string, unknown>
  const subject = getClaimString(profile, ["sub"])
  const fullName =
    getClaimString(profile, ["name"]) ??
    [getClaimString(profile, ["given_name"]), getClaimString(profile, ["family_name"])]
      .filter(Boolean)
      .join(" ")
      .trim()

  const email = getClaimString(profile, ["email", "preferred_username"]) ?? ""
  const name =
    fullName ||
    getClaimString(profile, ["preferred_username", "nickname", "email"]) ||
    subject ||
    i18n.t("coreUi.auth.defaultUserName")

  return {
    id: subject || email || name,
    name,
    email: email || subject || name,
    initials: computeInitials(name),
    role: extractRoleLabel(profile),
    avatarUrl: getClaimString(profile, ["picture"]),
  }
}

export function formatAuthError(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error
  }
  return i18n.t("coreUi.auth.oidcFallback")
}

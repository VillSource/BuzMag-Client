import { format, formatDistanceToNow, isValid, parseISO } from "date-fns"
import type { PagedResponseOfUserSessionDto } from "@/api/generated/types/PagedResponseOfUserSessionDto"
import type { UserSessionDto } from "@/api/generated/types/UserSessionDto"
import {
  parsePagedResponse,
  type IdentityPagedResult,
} from "@/lib/identity/identity-api-parsers"

export interface IdentitySession {
  id: string
  userId: string | null
  userName: string
  userEmail: string
  ipAddress: string
  deviceType: string
  browserLabel: string
  osLabel: string
  deviceSummary: string
  createdAt: string
  lastActivityAt: string
  expiresAt: string
  isActive: boolean
  isCurrentSession: boolean
}

function clean(value: string | null | undefined, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback
}

function joinNameAndVersion(
  name: string | null | undefined,
  version: string | null | undefined
): string {
  const cleanName = clean(name)
  const cleanVersion = clean(version)
  if (!cleanName) {
    return ""
  }
  return cleanVersion ? `${cleanName} ${cleanVersion}` : cleanName
}

export function normalizeSession(dto: UserSessionDto): IdentitySession {
  const browserLabel =
    joinNameAndVersion(dto.browser, dto.browserVersion) || "Unknown browser"
  const osLabel =
    joinNameAndVersion(dto.operatingSystem, dto.osVersion) || "Unknown OS"
  const deviceType = clean(dto.deviceType) || "Desktop"

  return {
    id: clean(dto.id),
    userId: clean(dto.userId) || null,
    userName: clean(dto.userName),
    userEmail: clean(dto.userEmail),
    ipAddress: clean(dto.ipAddress) || "—",
    deviceType,
    browserLabel,
    osLabel,
    deviceSummary: `${browserLabel} · ${osLabel}`,
    createdAt: clean(dto.createdAt),
    lastActivityAt: clean(dto.lastActivityAt),
    expiresAt: clean(dto.expiresAt),
    isActive: Boolean(dto.isActive),
    isCurrentSession: Boolean(dto.isCurrentSession),
  }
}

export function parsePagedSessions(
  raw: PagedResponseOfUserSessionDto | undefined,
  fallbackPage = 1,
  fallbackPageSize = 10
): IdentityPagedResult<IdentitySession> {
  return parsePagedResponse(raw, normalizeSession, fallbackPage, fallbackPageSize)
}

export function formatSessionRelativeTime(isoString: string): string {
  if (!isoString) {
    return "—"
  }
  const date = parseISO(isoString)
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : "—"
}

export function formatSessionDateTime(isoString: string): string {
  if (!isoString) {
    return "—"
  }
  const date = parseISO(isoString)
  return isValid(date) ? format(date, "MMM d, yyyy · HH:mm") : "—"
}

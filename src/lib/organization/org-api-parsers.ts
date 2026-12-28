import type { Address } from "@/api/generated/types/Address"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { parseIsoCalendarDate } from "@/lib/iso-calendar-date"
import { firstFieldValidationMessage, firstValidationMessage } from "@/lib/validation-message"

export interface OrgPagedResult<T> {
  items: T[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export interface RawOrgPaged<T> {
  items?: T[]
  pageNumber?: number | string
  pageSize?: number | string
  totalCount?: number | string
  totalPages?: number | string
  hasNext?: boolean
  hasPrevious?: boolean
}

export function toSafeNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : fallback
  }
  return fallback
}

function resolveBool(value: boolean | undefined, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

export function parseOrgPaged<T>(
  raw: RawOrgPaged<T> | undefined,
  fallbackPage = 1,
  fallbackPageSize = 10
): OrgPagedResult<T> {
  const source: RawOrgPaged<T> = raw ?? {}
  const items = Array.isArray(source.items) ? source.items : []
  const pageNumber = Math.max(1, Math.trunc(toSafeNumber(source.pageNumber, fallbackPage)))
  const pageSize = Math.max(1, Math.trunc(toSafeNumber(source.pageSize, fallbackPageSize)))
  const totalCount = Math.max(0, Math.trunc(toSafeNumber(source.totalCount, items.length)))
  const totalPages = Math.max(
    1,
    Math.trunc(toSafeNumber(source.totalPages, Math.ceil(totalCount / pageSize)))
  )

  return {
    items,
    pageNumber,
    pageSize,
    totalCount,
    totalPages,
    hasNext: resolveBool(source.hasNext, pageNumber < totalPages),
    hasPrevious: resolveBool(source.hasPrevious, pageNumber > 1),
  }
}

export function safeStr(value: string | null | undefined, fallback = ""): string {
  return value ?? fallback
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function extractPayloadMessage(payload: unknown): string | null {
  if (!isRecord(payload)) {
    return null
  }
  const errMsg = firstFieldValidationMessage(payload.errors)
  if (errMsg) {
    return errMsg
  }
  const text = payload.detail ?? payload.title ?? payload.message
  if (typeof text === "string" && text.trim().length > 0) {
    return text.trim()
  }
  return firstValidationMessage(payload.messages)
}

export function formatOrgError(error: unknown, fallback: string): string {
  if (isRecord(error) && "data" in error) {
    const nested = extractPayloadMessage(error.data)
    if (nested) {
      return nested
    }
  }
  const direct = extractPayloadMessage(error)
  if (direct) {
    return direct
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }
  return fallback
}

export function formatOrgDate(value: string | null | undefined): string {
  if (!value) {
    return "—"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "—"
  }
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsed)
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) {
    return ""
  }
  const calendarDate = value.trim().slice(0, 10)
  if (!parseIsoCalendarDate(calendarDate)) return ""
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? calendarDate : parsed.toISOString().slice(0, 10)
}

export function fromDateInputValue(value: string): string | null {
  return parseIsoCalendarDate(value.trim())?.toISOString() ?? null
}

export function normalizeNullableText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function formatAddressSummary(address: Address | null | undefined): string {
  if (!address) {
    return "—"
  }
  if (address.rawAddress?.trim()) {
    return address.rawAddress.trim()
  }
  const parts = [
    address.houseNo,
    address.building,
    address.road,
    address.subDistrict,
    address.district,
    address.province,
    address.postalCode,
    address.country,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts.join(", ") : "—"
}

export function buildOptionItemsMap(
  options: UnifiedOptionItemDto[],
  extraItems?: Record<string, string>
): Record<string, string> {
  const map: Record<string, string> = { ...extraItems }
  for (const item of options) {
    map[item.value] = item.label
  }
  return map
}

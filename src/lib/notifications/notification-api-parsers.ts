import { formatDistanceToNow } from "date-fns"
import type { NotificationItem } from "@/adapters/types"
import type { NotificationCreatedPayload } from "@/lib/realtime/app-hub-events"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null
}

function formatRelativeTime(isoUtc: string | null): string {
  if (!isoUtc) {
    return "Just now"
  }
  const parsed = new Date(isoUtc)
  if (Number.isNaN(parsed.getTime())) {
    return "Just now"
  }
  return formatDistanceToNow(parsed, { addSuffix: true })
}

function computeSourceInitials(source: string | null, title: string): string {
  const basis = source || title || "SY"
  const words = basis
    .split(/[\s._-]+/)
    .map((w) => w.trim())
    .filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }
  return (words[0]?.slice(0, 2) ?? "SY").toUpperCase()
}

const LINK_MODULE_PREFIXES: readonly [string, string][] = [
  ["/approvals", "approvals"],
  ["/chat", "chat"],
  ["/files", "files"],
]

const SOURCE_MODULE_MAP: Record<string, string> = {
  chat: "chat",
  files: "files",
}

function inferModuleLocation(
  link: string | null,
  source: string | null,
  type: string | null
): { moduleId?: string; menuId?: string } {
  const linkMatch = link
    ? LINK_MODULE_PREFIXES.find(([prefix]) => link.startsWith(prefix))
    : undefined
  if (linkMatch) {
    return { moduleId: linkMatch[1] }
  }
  if (type === "workflow.task") {
    return { moduleId: "approvals", menuId: "awaiting" }
  }
  const sourceModule = source ? SOURCE_MODULE_MAP[source.toLowerCase()] : undefined
  return sourceModule ? { moduleId: sourceModule } : {}
}

function resolveIsRead(raw: Record<string, unknown>): boolean {
  if (typeof raw.isRead === "boolean") {
    return raw.isRead
  }
  if (typeof raw.read === "boolean") {
    return raw.read
  }
  return Boolean(toStringOrNull(raw.readAtUtc))
}

export function normalizeNotificationItem(raw: unknown): NotificationItem | null {
  if (!isRecord(raw)) {
    return null
  }
  const id = toStringOrNull(raw.id)
  if (!id) {
    return null
  }

  const title = toStringOrNull(raw.title) ?? "Notification"
  const body = toStringOrNull(raw.body) ?? toStringOrNull(raw.description) ?? ""
  const link = toStringOrNull(raw.link)
  const source = toStringOrNull(raw.source)
  const type = toStringOrNull(raw.type)
  const createdAtUtc = toStringOrNull(raw.createdAtUtc) ?? toStringOrNull(raw.createdOnUtc)

  const location = inferModuleLocation(link, source, type)

  return {
    id,
    title,
    description: body,
    timestamp: formatRelativeTime(createdAtUtc),
    read: resolveIsRead(raw),
    link,
    source: source ?? undefined,
    type: type ?? undefined,
    createdAtUtc: createdAtUtc ?? undefined,
    moduleId: location.moduleId,
    menuId: location.menuId,
    actorInitials: computeSourceInitials(source, title),
  }
}

function extractRawNotificationArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw
  }
  if (!isRecord(raw)) {
    return []
  }
  if (Array.isArray(raw.items)) {
    return raw.items
  }
  if (Array.isArray(raw.data)) {
    return raw.data
  }
  if (Array.isArray(raw.notifications)) {
    return raw.notifications
  }
  return []
}

export function parseNotificationsListResponse(raw: unknown): NotificationItem[] {
  return extractRawNotificationArray(raw)
    .map(normalizeNotificationItem)
    .filter((item): item is NotificationItem => item !== null)
}

export function parseUnreadNotificationCountResponse(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, raw)
  }
  const unwrapped = isRecord(raw) && isRecord(raw.data) ? raw.data : raw
  if (!isRecord(unwrapped)) {
    return 0
  }
  const candidate = unwrapped.unreadCount ?? unwrapped.count ?? unwrapped.total ?? 0
  const num = Number(candidate)
  return Number.isFinite(num) ? Math.max(0, num) : 0
}

export function mapRealtimeNotificationToItem(
  payload: NotificationCreatedPayload
): NotificationItem {
  const location = inferModuleLocation(
    payload.link ?? null,
    payload.source ?? null,
    payload.type ?? null
  )
  return {
    id: payload.id,
    title: payload.title || "Notification",
    description: payload.body ?? "",
    timestamp: formatRelativeTime(payload.createdAtUtc),
    read: false,
    link: payload.link,
    source: payload.source,
    type: payload.type,
    createdAtUtc: payload.createdAtUtc,
    moduleId: location.moduleId,
    menuId: location.menuId,
    actorInitials: computeSourceInitials(payload.source, payload.title),
  }
}

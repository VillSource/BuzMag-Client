import type { ApprovalLogItemDto } from "@/api/generated/types/ApprovalLogItemDto"

export const activityFilters = ["action", "system", "comment"]

export function isSystemActor(name: string | null) {
  const actor = name?.trim()
  return !actor || actor.toLowerCase() === "system"
}

export function matchesActivity(log: ApprovalLogItemDto, selected: string[]) {
  if (log.eventType === "Commented") return selected.includes("comment")
  if (selected.includes("comment") && log.comment?.trim()) return true
  return selected.includes(isSystemActor(log.actorName) ? "system" : "action")
}

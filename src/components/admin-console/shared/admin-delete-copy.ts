import type { TFunction } from "i18next"

const descriptions: Record<string, string> = {
  "will be soft-deleted.": "softDelete",
  "will be soft-deleted from the hierarchy.": "softDeleteHierarchy",
  "and all associated tax branches will be soft-deleted.": "softDeleteBranches",
  "will be removed.": "remove",
  "will be removed from this legal entity.": "removeEntity",
  "will be soft-deleted from this legal entity.": "softDeleteEntity",
  "will be removed if no active units depend on it.": "removeIfUnused",
  "will be removed. Members will lose roles inherited from this group.": "removeGroup",
  "will be permanently removed and detached from assigned users.": "removeRole",
  "will be permanently removed from this tenant.": "removeUser",
  "will be permanently removed along with its holiday entries.": "removeCalendar",
  "will be removed from this calendar.": "removeHoliday",
  "will be permanently deleted.": "permanentDelete",
  "will be permanently deleted if not referenced.": "permanentDeleteIfUnused",
}
const actions: Record<string, string> = {
  Delete: "delete",
  "Delete group": "deleteGroup",
  "Delete role": "deleteRole",
  "Delete user": "deleteUser",
}

export function translateDeleteDescription(t: TFunction, description: string) {
  const key = descriptions[description]
  return key ? t(`adminConsole.confirmations.${key}`, { defaultValue: description }) : description
}

export function translateDeleteAction(t: TFunction, label: string) {
  if (label === "Revoke session") {
    return t("adminUi.shared.confirmations.revokeSession", { defaultValue: "Revoke session" })
  }
  const key = actions[label]
  return key ? t(`adminConsole.confirmations.${key}`, { defaultValue: label }) : label
}

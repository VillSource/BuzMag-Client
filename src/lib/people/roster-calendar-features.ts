import type { EffectiveDayScheduleDto } from "@/api/generated/types/EffectiveDayScheduleDto"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { Feature } from "@/components/kibo-ui/calendar"
import i18n from "@/lib/i18n"
import { formatTimeShort } from "@/lib/people/time-attendance-helpers"

export function checkIsDayOff(
  roster?: ShiftRosterEntryDto,
  resolved?: EffectiveDayScheduleDto
): boolean {
  if (roster?.entryType === "WEEKLY_OFF" || roster?.entryType === "HOLIDAY_OFF") {
    return true
  }
  return resolved?.dayType === "WEEKLY_OFF" || resolved?.dayType === "PUBLIC_HOLIDAY_OFF"
}

function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

function buildShiftLabel(shift: ShiftDefinitionDto): string {
  return `${shift.code} ${formatTimeShort(shift.startTime)}–${formatTimeShort(shift.endTime)}`
}

function buildShiftOrOffFeature({
  iso,
  date,
  resolved,
  roster,
  shift,
}: {
  iso: string
  date: Date
  resolved: EffectiveDayScheduleDto
  roster?: ShiftRosterEntryDto
  shift?: ShiftDefinitionDto
}): Feature | null {
  if (shift) {
    return {
      id: `shift-${iso}`,
      name: buildShiftLabel(shift),
      startAt: date,
      endAt: date,
      status: {
        id: shift.refId,
        name: shift.name,
        color: shift.colorHex || "#2563eb",
      },
    }
  }
  if (resolved.startTime) {
    return {
      id: `res-${iso}`,
      name: `${formatTimeShort(resolved.startTime)}–${formatTimeShort(resolved.endTime)}`,
      startAt: date,
      endAt: date,
      status: {
        id: "resolved",
        name: i18n.t("peopleUi.roster.calendar.scheduled"),
        color: "#2563eb",
      },
    }
  }
  if (checkIsDayOff(roster, resolved)) {
    return {
      id: `off-${iso}`,
      name: i18n.t("people.text_cb89ac3ade"),
      startAt: date,
      endAt: date,
      status: { id: "off", name: i18n.t("peopleUi.roster.calendar.off"), color: "#94a3b8" },
    }
  }
  return null
}

function buildRosterOnlyFeature(
  iso: string,
  roster: ShiftRosterEntryDto,
  shiftsById: Map<string, ShiftDefinitionDto>
): Feature {
  const date = parseLocalDate(iso)
  const shift = roster.shiftDefinitionRefId
    ? shiftsById.get(roster.shiftDefinitionRefId)
    : undefined
  return {
    id: `roster-${iso}`,
    name: shift ? buildShiftLabel(shift) : roster.entryType,
    startAt: date,
    endAt: date,
    status: {
      id: roster.refId,
      name: roster.status,
      color: shift?.colorHex || "#64748b",
    },
  }
}

function buildResolvedFeatures(
  resolved: EffectiveDayScheduleDto,
  roster: ShiftRosterEntryDto | undefined,
  shiftsById: Map<string, ShiftDefinitionDto>
): Feature[] {
  const iso = resolved.date.slice(0, 10)
  const date = parseLocalDate(iso)
  const shiftId = roster?.shiftDefinitionRefId ?? resolved.shiftDefinitionRefId ?? null
  const shift = shiftId ? shiftsById.get(shiftId) : undefined
  const out: Feature[] = []

  if (resolved.isPublicHoliday) {
    out.push({
      id: `hol-${iso}`,
      name: resolved.holidayName || i18n.t("peopleUi.roster.calendar.publicHoliday"),
      startAt: date,
      endAt: date,
      status: { id: "holiday", name: i18n.t("peopleUi.roster.calendar.holiday"), color: "#e11d48" },
    })
  }
  const dayItem = buildShiftOrOffFeature({
    iso,
    date,
    resolved,
    roster,
    shift,
  })
  if (dayItem) out.push(dayItem)
  return out
}

export function buildRosterCalendarFeatures({
  resolvedDays,
  rosterByDate,
  shiftsById,
}: {
  resolvedDays: EffectiveDayScheduleDto[]
  rosterByDate: Map<string, ShiftRosterEntryDto>
  shiftsById: Map<string, ShiftDefinitionDto>
}): Feature[] {
  const items: Feature[] = []
  const seenDates = new Set<string>()

  for (const resolved of resolvedDays) {
    const iso = resolved.date.slice(0, 10)
    seenDates.add(iso)
    items.push(...buildResolvedFeatures(resolved, rosterByDate.get(iso), shiftsById))
  }

  for (const [iso, roster] of rosterByDate.entries()) {
    if (!seenDates.has(iso)) {
      items.push(buildRosterOnlyFeature(iso, roster, shiftsById))
    }
  }

  return items
}

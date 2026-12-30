import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import type { ShiftDefinitionDto } from "@/api/generated/types/ShiftDefinitionDto"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"
import { formatTimeShort, WEEKDAY_SHORT_KEYS } from "@/lib/people/time-attendance-helpers"

export function RosterMatrixCell({
  entry,
  shift,
  entryTypeLabels,
  onClick,
}: Readonly<{
  entry?: ShiftRosterEntryDto
  shift?: ShiftDefinitionDto
  entryTypeLabels: Record<string, string>
  onClick: () => void
}>) {
  const { t: tPeople } = useTranslation()

  let content: React.ReactNode = <span className="text-[10px] text-muted-foreground/40">+</span>
  if (shift) {
    content = (
      <>
        <span
          className="flex w-full items-center justify-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold text-white"
          style={{ backgroundColor: shift.colorHex || "#2563eb" }}
        >
          <span className="truncate">{shift.code}</span>
          {entry?.status !== "PUBLISHED" && (
            <span
              className="size-1.5 shrink-0 rounded-full bg-amber-300"
              title={tPeople("people.text_23d33e22ac")}
            />
          )}
        </span>
        <span className="mt-0.5 text-[9px] text-muted-foreground">
          {formatTimeShort(shift.startTime)}–{formatTimeShort(shift.endTime)}
        </span>
      </>
    )
  } else if (entry) {
    content = (
      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
        {getOptionLabel(entryTypeLabels, entry.entryType)}
      </span>
    )
  }

  return (
    <td className="p-1 text-center">
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-11 w-full flex-col items-center justify-center rounded-md border border-dashed border-transparent px-1.5 py-1 transition-colors hover:border-primary/40 hover:bg-muted/50"
      >
        {content}
      </button>
    </td>
  )
}

export function RosterMatrixTable({
  workers,
  weekDates,
  rosterByEmployee,
  shiftsById,
  entryTypeLabels,
  onSelectCell,
}: Readonly<{
  workers: UnifiedOptionItemDto[]
  weekDates: string[]
  rosterByEmployee: Map<string, ShiftRosterEntryDto[]>
  shiftsById: Map<string, ShiftDefinitionDto>
  entryTypeLabels: Record<string, string>
  onSelectCell: (
    employeeId: string,
    employeeName: string,
    workDate: string,
    roster?: ShiftRosterEntryDto
  ) => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-192 border-collapse text-xs">
        <thead>
          <tr className="border-b bg-muted/30">
            <th className="w-52 px-3 py-2.5 text-left font-semibold">
              {tPeople("people.text_99edd8c8e6")}
            </th>
            {weekDates.map((iso, idx) => (
              <th key={iso} className="px-2 py-2.5 text-center font-medium text-muted-foreground">
                <div>{tPeople(WEEKDAY_SHORT_KEYS[idx])}</div>
                <div className="font-mono text-[10px]">{iso.slice(5)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {workers.map((worker) => {
            const byDate = new Map(
              (rosterByEmployee.get(worker.value) ?? []).map((e) => [e.workDate.slice(0, 10), e])
            )
            return (
              <tr key={worker.value} className="hover:bg-muted/20">
                <td className="max-w-52 truncate px-3 py-2 font-medium">{worker.label}</td>
                {weekDates.map((iso) => {
                  const entry = byDate.get(iso)
                  const shift = entry?.shiftDefinitionRefId
                    ? shiftsById.get(entry.shiftDefinitionRefId)
                    : undefined
                  return (
                    <RosterMatrixCell
                      key={iso}
                      entry={entry}
                      shift={shift}
                      entryTypeLabels={entryTypeLabels}
                      onClick={() => onSelectCell(worker.value, worker.label, iso, entry)}
                    />
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

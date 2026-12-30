import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { PositionVacancyResponse } from "@/api/generated/types/PositionVacancyResponse"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

function computeCapacity(row: PositionVacancyResponse) {
  const hc = Math.max(1, toSafeNumber(row.headcount))
  const filled = toSafeNumber(row.filledCount)
  const vacant = toSafeNumber(row.vacancyCount)
  const pct = Math.min(100, Math.round((filled / hc) * 100))
  return { headcount: toSafeNumber(row.headcount), filled, vacant, pct }
}

export function VacancyMobileList({
  items,
  onInspect,
}: Readonly<{
  items: PositionVacancyResponse[]
  onInspect: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col divide-y">
      {items.map((row) => {
        const cap = computeCapacity(row)
        return (
          <button
            key={row.positionRefId}
            type="button"
            onClick={() => onInspect(row.positionRefId)}
            className="flex flex-col gap-2 px-3.5 py-3 text-left transition-colors active:bg-muted/50"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {row.positionCode}
                </Badge>
                <span className="truncate text-sm font-medium">{row.title}</span>
              </div>
              {row.isVacant ? (
                <Badge variant="destructive" className="text-[11px]">
                  {_adminOrgT("orgUi.positions.vacancy.openBadge", { count: cap.vacant })}
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[11px]">
                  {_adminOrgT("organization.text.ka7419509e7", { defaultValue: "Filled" })}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Progress value={cap.pct} className="h-1.5 flex-1" />
              <span className="text-xs tabular-nums text-muted-foreground">
                {cap.filled}/{cap.headcount}
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}

export function VacancyDesktopTable({
  items,
  onInspect,
}: Readonly<{
  items: PositionVacancyResponse[]
  onInspect: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.kcf1c85adba", { defaultValue: "Position" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k45bd908df4", { defaultValue: "Capacity" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.ka7419509e7", { defaultValue: "Filled" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k8e4aafd764", { defaultValue: "Vacancies" })}
          </TableHead>
          <TableHead className="pr-6">
            {_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((row) => {
          const cap = computeCapacity(row)
          return (
            <TableRow
              key={row.positionRefId}
              onClick={() => onInspect(row.positionRefId)}
              className="cursor-pointer"
            >
              <TableCell className="pl-6">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {row.positionCode}
                  </span>
                  <span className="font-medium">{row.title}</span>
                </div>
              </TableCell>
              <TableCell className="w-44">
                <div className="flex items-center gap-2">
                  <Progress value={cap.pct} className="h-1.5 flex-1" />
                  <span className="text-xs tabular-nums text-muted-foreground">{cap.pct}%</span>
                </div>
              </TableCell>
              <TableCell className="tabular-nums">
                {cap.filled} / {cap.headcount}
              </TableCell>
              <TableCell>
                {row.isVacant ? (
                  <Badge variant="destructive">
                    {_adminOrgT("orgUi.positions.vacancy.vacantBadge", { count: cap.vacant })}
                  </Badge>
                ) : (
                  <Badge variant="secondary">
                    {_adminOrgT("organization.text.k10b28a8c1e", { defaultValue: "Full" })}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="pr-6">
                <OrgStatusBadge active={row.isActive} />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

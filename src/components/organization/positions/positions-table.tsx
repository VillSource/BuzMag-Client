import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  EyeIcon,
  Maximize2Icon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { PositionSummaryResponse } from "@/api/generated/types/PositionSummaryResponse"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import { toSafeNumber } from "@/lib/organization/org-api-parsers"

export interface PositionsTableProps {
  items: PositionSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: PositionSummaryResponse) => void
  onDelete: (item: PositionSummaryResponse) => void
}

function buildActions(item: PositionSummaryResponse, props: PositionsTableProps) {
  return [
    {
      id: "inspect",
      label: "Quick inspect",
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(item.refId),
    },
    {
      id: "detail",
      label: "Open full detail",
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(item.refId),
    },
    {
      id: "edit",
      label: "Edit",
      icon: <PencilIcon />,
      separatorBefore: true,
      onSelect: () => props.onEdit(item.refId),
    },
    {
      id: "toggle",
      label: item.isActive ? "Deactivate" : "Activate",
      icon: item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
      onSelect: () => props.onToggleActive(item),
    },
    {
      id: "delete",
      label: "Delete",
      icon: <Trash2Icon />,
      variant: "destructive" as const,
      separatorBefore: true,
      onSelect: () => props.onDelete(item),
    },
  ]
}

function PositionsMobileList(props: Readonly<PositionsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <div className="flex flex-col divide-y">
      {props.items.map((item) => (
        <div key={item.refId} className="flex items-start justify-between gap-3 px-3.5 py-3">
          <button
            type="button"
            onClick={() => props.onInspect(item.refId)}
            className="flex min-w-0 flex-1 flex-col gap-1 text-left"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {item.code}
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                {item.jobGradeCode}
              </Badge>
              {item.isLeadership && (
                <Badge variant="outline" className="text-[11px]">
                  {_adminOrgT("organization.text.kf5427e8f6f", { defaultValue: "Leadership" })}
                </Badge>
              )}
              <OrgStatusBadge active={item.isActive} />
            </div>
            <span className="truncate text-sm font-medium">{item.title}</span>
            <span className="truncate text-xs text-muted-foreground">
              {_adminOrgT("orgUi.positions.table.mobileMeta", {
                legalEntityName: item.legalEntityName,
                jobCode: item.jobCode,
                headcount: toSafeNumber(item.headcount),
              })}
            </span>
          </button>
          <OrgRowActions
            title={item.title}
            subtitle={item.code}
            items={buildActions(item, props)}
          />
        </div>
      ))}
    </div>
  )
}

export function PositionsTable(props: Readonly<PositionsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <PositionsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.kcf1c85adba", { defaultValue: "Position" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k18985e0e03", { defaultValue: "Job / Grade" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k75defa3dfe", { defaultValue: "Reports To" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k69f0dd6e7a", { defaultValue: "Headcount" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kbae7d5be70", { defaultValue: "Status" })}
          </TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {_adminOrgT("organization.text.kc3cd636a58", { defaultValue: "Actions" })}
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.items.map((item) => (
          <TableRow
            key={item.refId}
            onClick={() => props.onInspect(item.refId)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">{item.code}</span>
                  <span className="font-medium">{item.title}</span>
                  {item.isLeadership && (
                    <Badge variant="outline" className="text-[11px]">
                      {_adminOrgT("organization.text.kf5427e8f6f", { defaultValue: "Leadership" })}
                    </Badge>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {item.legalEntityName} · {item.intlTitle}
                </span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xs">{item.jobCode}</span>
                <Badge variant="secondary">{item.jobGradeCode}</Badge>
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs text-muted-foreground">
              {item.reportsToCode ?? "—"}
            </TableCell>
            <TableCell className="tabular-nums">{toSafeNumber(item.headcount)}</TableCell>
            <TableCell>
              <OrgStatusBadge active={item.isActive} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={item.title}
                subtitle={item.code}
                items={buildActions(item, props)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

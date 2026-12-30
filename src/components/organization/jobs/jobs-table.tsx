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
import type { JobSummaryResponse } from "@/api/generated/types/JobSummaryResponse"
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

export interface JobsTableProps {
  items: JobSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: JobSummaryResponse) => void
  onDelete: (item: JobSummaryResponse) => void
}

function buildActions(item: JobSummaryResponse, props: JobsTableProps) {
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

function JobsMobileList(props: Readonly<JobsTableProps>) {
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
              <OrgStatusBadge active={item.isActive} />
            </div>
            <span className="truncate text-sm font-medium">{item.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {item.familyName ? `${item.familyName} · ` : ""}
              {item.intlName}
            </span>
          </button>
          <OrgRowActions title={item.name} subtitle={item.code} items={buildActions(item, props)} />
        </div>
      ))}
    </div>
  )
}

export function JobsTable(props: Readonly<JobsTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <JobsMobileList {...props} />
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.k30c8cb83b9", { defaultValue: "Job" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k4efb6cb7c0", { defaultValue: "Family" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kaecc49c153", { defaultValue: "Grade" })}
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
                  <span className="font-medium">{item.name}</span>
                </div>
                <span className="text-xs text-muted-foreground">{item.intlName}</span>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">{item.familyName ?? "—"}</TableCell>
            <TableCell>
              <Badge variant="outline">
                {_adminOrgT("orgUi.jobs.table.gradeWithRank", {
                  code: item.jobGradeCode,
                  rank: toSafeNumber(item.jobGradeRankOrder),
                })}
              </Badge>
            </TableCell>
            <TableCell>
              <OrgStatusBadge active={item.isActive} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={item.name}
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

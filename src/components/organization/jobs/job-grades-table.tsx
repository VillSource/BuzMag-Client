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
import type { JobGradeSummaryResponse } from "@/api/generated/types/JobGradeSummaryResponse"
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

export interface JobGradesTableProps {
  items: JobGradeSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: JobGradeSummaryResponse) => void
  onDelete: (item: JobGradeSummaryResponse) => void
}

function buildActions(item: JobGradeSummaryResponse, props: JobGradesTableProps) {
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

function JobGradesMobileList(props: Readonly<JobGradesTableProps>) {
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
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {item.code}
              </Badge>
              <Badge variant="secondary" className="text-[11px] tabular-nums">
                {_adminOrgT("organization.text.kdd48a11495", { defaultValue: "Rank" })}{" "}
                {toSafeNumber(item.rankOrder)}
              </Badge>
              <OrgStatusBadge active={item.isActive} />
            </div>
            <span className="truncate text-sm font-medium">{item.name}</span>
            <span className="truncate text-xs text-muted-foreground">{item.intlName}</span>
          </button>
          <OrgRowActions title={item.name} subtitle={item.code} items={buildActions(item, props)} />
        </div>
      ))}
    </div>
  )
}

export function JobGradesTable(props: Readonly<JobGradesTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <JobGradesMobileList {...props} />
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.k7a81c730b4", { defaultValue: "Job Grade" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k1802f802c7", { defaultValue: "Rank Order" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k55f8ebc805", { defaultValue: "Description" })}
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
            <TableCell className="tabular-nums">{toSafeNumber(item.rankOrder)}</TableCell>
            <TableCell className="max-w-xs truncate text-muted-foreground">
              {item.description || "—"}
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

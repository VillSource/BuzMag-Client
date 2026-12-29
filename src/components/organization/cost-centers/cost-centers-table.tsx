import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  CheckCircle2Icon,
  EyeIcon,
  LockIcon,
  LockOpenIcon,
  Maximize2Icon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { CostCenterSummaryResponse } from "@/api/generated/types/CostCenterSummaryResponse"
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

export interface CostCentersTableProps {
  items: CostCenterSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (refId: string) => void
  onToggleActive: (item: CostCenterSummaryResponse) => void
  onTogglePosting: (item: CostCenterSummaryResponse) => void
  onDelete: (item: CostCenterSummaryResponse) => void
}

function buildActions(item: CostCenterSummaryResponse, props: CostCentersTableProps) {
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
      id: "posting",
      label: item.isPostingBlocked ? "Unblock posting" : "Block posting",
      icon: item.isPostingBlocked ? <LockOpenIcon /> : <LockIcon />,
      onSelect: () => props.onTogglePosting(item),
    },
    {
      id: "active",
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

function CostCentersMobileList(props: Readonly<CostCentersTableProps>) {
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
              <OrgStatusBadge active={item.isActive} />
              {item.isPostingBlocked && (
                <Badge variant="destructive" className="text-[11px]">
                  {_adminOrgT("organization.text.k0950f1f108", { defaultValue: "Posting blocked" })}
                </Badge>
              )}
            </div>
            <span className="truncate text-sm font-medium">{item.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {item.legalEntityName} · {item.functionType}
            </span>
          </button>
          <OrgRowActions title={item.name} subtitle={item.code} items={buildActions(item, props)} />
        </div>
      ))}
    </div>
  )
}

export function CostCentersTable(props: Readonly<CostCentersTableProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const isMobile = useIsMobile()
  if (isMobile) {
    return <CostCentersMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {_adminOrgT("organization.text.k0bb51c57ed", { defaultValue: "Cost Center" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.k676b9f8436", { defaultValue: "Legal Entity" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kf1e410ad14", { defaultValue: "Function" })}
          </TableHead>
          <TableHead>
            {_adminOrgT("organization.text.kb5bb5e2a72", { defaultValue: "Posting" })}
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
            <TableCell className="text-muted-foreground">{item.legalEntityName}</TableCell>
            <TableCell>
              <Badge variant="outline">{item.functionType}</Badge>
            </TableCell>
            <TableCell>
              {item.isPostingBlocked ? (
                <Badge variant="destructive">
                  {_adminOrgT("organization.text.k99613c74ce", { defaultValue: "Blocked" })}
                </Badge>
              ) : (
                <Badge variant="secondary">
                  {_adminOrgT("organization.text.kcf9b77061f", { defaultValue: "Open" })}
                </Badge>
              )}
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

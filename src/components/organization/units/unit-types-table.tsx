import {
  CheckCircle2Icon,
  EyeIcon,
  Maximize2Icon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { OrganizationUnitTypeSummaryResponse } from "@/api/generated/types/OrganizationUnitTypeSummaryResponse"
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

export interface UnitTypesTableProps {
  items: OrganizationUnitTypeSummaryResponse[]
  onInspect: (refId: string) => void
  onOpenFullPage: (refId: string) => void
  onEdit: (item: OrganizationUnitTypeSummaryResponse) => void
  onToggleActive: (item: OrganizationUnitTypeSummaryResponse) => void
  onDelete: (item: OrganizationUnitTypeSummaryResponse) => void
}

function buildActions(
  item: OrganizationUnitTypeSummaryResponse,
  props: UnitTypesTableProps
) {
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
      onSelect: () => props.onEdit(item),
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

function UnitTypesMobileList(props: UnitTypesTableProps) {
  return (
    <div className="flex flex-col divide-y">
      {props.items.map((item) => (
        <div
          key={item.refId}
          role="button"
          tabIndex={0}
          onClick={() => props.onInspect(item.refId)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              props.onInspect(item.refId)
            }
          }}
          className="flex items-start justify-between gap-3 px-3.5 py-3"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="font-mono text-[11px]">
                {item.code}
              </Badge>
              <Badge variant="secondary" className="text-[11px]">
                Level {toSafeNumber(item.level)}
              </Badge>
              <OrgStatusBadge active={item.isActive} />
            </div>
            <span className="truncate text-sm font-medium">{item.name}</span>
            <span className="truncate text-xs text-muted-foreground">
              {item.intlName}
            </span>
          </div>
          <OrgRowActions
            title={item.name}
            subtitle={item.code}
            items={buildActions(item, props)}
          />
        </div>
      ))}
    </div>
  )
}

export function UnitTypesTable(props: UnitTypesTableProps) {
  const isMobile = useIsMobile()
  if (isMobile) {
    return <UnitTypesMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Unit Type</TableHead>
          <TableHead>Level</TableHead>
          <TableHead>Description</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-14 pr-6 text-right">Actions</TableHead>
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
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.code}
                  </span>
                  <span className="font-medium">{item.name}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {item.intlName}
                </span>
              </div>
            </TableCell>
            <TableCell className="tabular-nums">
              {toSafeNumber(item.level)}
            </TableCell>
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

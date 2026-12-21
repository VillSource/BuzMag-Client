import {
  BriefcaseIcon,
  CheckCircle2Icon,
  EyeIcon,
  Maximize2Icon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { PersonSummaryDto } from "@/api/generated/types/PersonSummaryDto"
import { OrgStatusBadge } from "@/components/organization/shared/org-list-primitives"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import { PersonInitialsAvatar } from "@/components/people/shared/people-primitives"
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
import { toSafeNumber } from "@/lib/people/people-api-parsers"

export interface PersonsTableProps {
  items: PersonSummaryDto[]
  onInspect: (personRefId: string) => void
  onOpenFullPage: (personRefId: string) => void
  onHire: (personRefId: string) => void
  onToggleActive: (item: PersonSummaryDto) => void
  onDelete: (item: PersonSummaryDto) => void
}

function buildPersonActions(item: PersonSummaryDto, props: PersonsTableProps) {
  return [
    {
      id: "inspect",
      label: "Quick inspect",
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(item.referenceId),
    },
    {
      id: "full",
      label: "Open full profile",
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(item.referenceId),
    },
    {
      id: "hire",
      label: "Hire into company",
      icon: <BriefcaseIcon />,
      separatorBefore: true,
      onSelect: () => props.onHire(item.referenceId),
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

function PersonsMobileList(props: PersonsTableProps) {
  return (
    <div className="flex flex-col divide-y">
      {props.items.map((item) => (
        <div
          key={item.referenceId}
          role="button"
          tabIndex={0}
          onClick={() => props.onInspect(item.referenceId)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              props.onInspect(item.referenceId)
            }
          }}
          className="flex items-start justify-between gap-3 px-3.5 py-3"
        >
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <PersonInitialsAvatar fullName={item.fullName} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-medium">
                  {item.fullName}
                </span>
                <OrgStatusBadge active={item.isActive} />
              </div>
              <span className="truncate text-xs text-muted-foreground">
                {item.primaryWorkEmail}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="text-[11px]">
                  {toSafeNumber(item.activeRelationshipCount)} engagements
                </Badge>
                {item.userId && (
                  <Badge variant="outline" className="text-[11px]">
                    User bound
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <OrgRowActions
            title={item.fullName}
            subtitle={item.primaryWorkEmail}
            items={buildPersonActions(item, props)}
          />
        </div>
      ))}
    </div>
  )
}

export function PersonsTable(props: PersonsTableProps) {
  const isMobile = useIsMobile()
  if (isMobile) {
    return <PersonsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Person</TableHead>
          <TableHead>Work Contact</TableHead>
          <TableHead>Identity User</TableHead>
          <TableHead>Engagements</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-14 pr-6 text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.items.map((item) => (
          <TableRow
            key={item.referenceId}
            onClick={() => props.onInspect(item.referenceId)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex items-center gap-3">
                <PersonInitialsAvatar fullName={item.fullName} />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-medium">
                    {item.title} {item.fullName}
                    {item.nickname ? ` (${item.nickname})` : ""}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {item.internationalTitle} {item.internationalFullName}
                  </span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span className="text-sm">{item.primaryWorkEmail}</span>
                {item.workPhone && (
                  <span className="text-xs text-muted-foreground">
                    {item.workPhone}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={item.userId ? "secondary" : "outline"}>
                {item.userId ? "Bound" : "Unbound"}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="tabular-nums">
                {toSafeNumber(item.activeRelationshipCount)} active
              </Badge>
            </TableCell>
            <TableCell>
              <OrgStatusBadge active={item.isActive} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={item.fullName}
                subtitle={item.primaryWorkEmail}
                items={buildPersonActions(item, props)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

import { EyeIcon, Maximize2Icon, UserIcon } from "lucide-react"
import type { WorkRelationshipSummaryDto } from "@/api/generated/types/WorkRelationshipSummaryDto"
import { OrgRowActions } from "@/components/organization/shared/org-row-actions"
import {
  PersonInitialsAvatar,
  WorkerStatusBadge,
} from "@/components/people/shared/people-primitives"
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
import { formatPeopleDate } from "@/lib/people/people-api-parsers"

export interface WorkersTableProps {
  items: WorkRelationshipSummaryDto[]
  onInspect: (workRelationshipRefId: string) => void
  onOpenFullPage: (workRelationshipRefId: string) => void
  onOpenPerson: (personRefId: string) => void
}

function buildWorkerActions(
  item: WorkRelationshipSummaryDto,
  props: WorkersTableProps
) {
  return [
    {
      id: "inspect",
      label: "Quick inspect",
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(item.referenceId),
    },
    {
      id: "full",
      label: "Open full detail",
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(item.referenceId),
    },
    {
      id: "person",
      label: "Open person profile",
      icon: <UserIcon />,
      separatorBefore: true,
      onSelect: () => props.onOpenPerson(item.personRefId),
    },
  ]
}

function WorkersMobileList(props: WorkersTableProps) {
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
                <Badge variant="outline" className="font-mono text-[11px]">
                  {item.workerCode}
                </Badge>
                <WorkerStatusBadge status={item.statusAsOf || item.currentStatus} />
              </div>
              <span className="truncate text-sm font-medium">
                {item.fullName}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {item.primaryPositionTitle
                  ? `${item.primaryPositionCode} — ${item.primaryPositionTitle}`
                  : item.engagementCategory}
              </span>
            </div>
          </div>
          <OrgRowActions
            title={item.fullName}
            subtitle={item.workerCode}
            items={buildWorkerActions(item, props)}
          />
        </div>
      ))}
    </div>
  )
}

export function WorkersTable(props: WorkersTableProps) {
  const isMobile = useIsMobile()
  if (isMobile) {
    return <WorkersMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Worker</TableHead>
          <TableHead>Engagement</TableHead>
          <TableHead>Primary Seat</TableHead>
          <TableHead>Hire Date</TableHead>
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
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {item.workerCode}
                    </span>
                    <span className="truncate font-medium">{item.fullName}</span>
                  </div>
                  <span className="truncate text-xs text-muted-foreground">
                    {item.primaryWorkEmail}
                  </span>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-col gap-0.5">
                <span className="text-sm">{item.workerType}</span>
                <span className="text-xs text-muted-foreground">
                  {item.engagementCategory}
                </span>
              </div>
            </TableCell>
            <TableCell>
              {item.primaryPositionTitle ? (
                <div className="flex flex-col">
                  <span className="text-sm font-medium">
                    {item.primaryPositionTitle}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.primaryPositionCode}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">Unassigned</span>
              )}
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {formatPeopleDate(item.hireDate)}
            </TableCell>
            <TableCell>
              <WorkerStatusBadge status={item.statusAsOf || item.currentStatus} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={item.fullName}
                subtitle={item.workerCode}
                items={buildWorkerActions(item, props)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

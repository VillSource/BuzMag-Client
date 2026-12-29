import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  props: WorkersTableProps,
  tPeople: ReturnType<typeof useTranslation>["t"]
) {
  return [
    {
      id: "inspect",
      label: tPeople("people.review.quickInspect"),
      icon: <EyeIcon />,
      onSelect: () => props.onInspect(item.referenceId),
    },
    {
      id: "full",
      label: tPeople("people.review.fullDetail"),
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(item.referenceId),
    },
    {
      id: "person",
      label: tPeople("people.review.personProfile"),
      icon: <UserIcon />,
      separatorBefore: true,
      onSelect: () => props.onOpenPerson(item.personRefId),
    },
  ]
}

function WorkersMobileList(props: Readonly<WorkersTableProps>) {
  const { t: tPeople } = useTranslation()
  return (
    <div className="flex flex-col divide-y">
      {props.items.map((item) => (
        <div key={item.referenceId} className="flex items-start justify-between gap-3 px-3.5 py-3">
          <button
            type="button"
            onClick={() => props.onInspect(item.referenceId)}
            className="flex min-w-0 flex-1 items-start gap-3 text-left"
          >
            <PersonInitialsAvatar fullName={item.fullName} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="font-mono text-[11px]">
                  {item.workerCode}
                </Badge>
                <WorkerStatusBadge status={item.statusAsOf || item.currentStatus} />
              </div>
              <span className="truncate text-sm font-medium">{item.fullName}</span>
              <span className="truncate text-xs text-muted-foreground">
                {item.primaryPositionTitle
                  ? `${item.primaryPositionCode} — ${item.primaryPositionTitle}`
                  : item.engagementCategory}
              </span>
            </div>
          </button>
          <OrgRowActions
            title={item.fullName}
            subtitle={item.workerCode}
            items={buildWorkerActions(item, props, tPeople)}
          />
        </div>
      ))}
    </div>
  )
}

export function WorkersTable(props: Readonly<WorkersTableProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  if (isMobile) {
    return <WorkersMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">{tPeople("people.text_99edd8c8e6")}</TableHead>
          <TableHead>{tPeople("people.text_4b1f1c7b9c")}</TableHead>
          <TableHead>{tPeople("people.text_c382302338")}</TableHead>
          <TableHead>{tPeople("people.text_a8d919de05")}</TableHead>
          <TableHead>{tPeople("people.text_bae7d5be70")}</TableHead>
          <TableHead className="w-14 pr-6 text-right">
            {tPeople("people.text_c3cd636a58")}
          </TableHead>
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
                <span className="text-xs text-muted-foreground">{item.engagementCategory}</span>
              </div>
            </TableCell>
            <TableCell>
              {item.primaryPositionTitle ? (
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{item.primaryPositionTitle}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {item.primaryPositionCode}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">
                  {tPeople("people.text_e57016edce")}
                </span>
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
                items={buildWorkerActions(item, props, tPeople)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

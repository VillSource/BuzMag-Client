import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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

function buildPersonActions(
  item: PersonSummaryDto,
  props: PersonsTableProps,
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
      label: tPeople("people.review.fullProfile"),
      icon: <Maximize2Icon />,
      onSelect: () => props.onOpenFullPage(item.referenceId),
    },
    {
      id: "hire",
      label: tPeople("people.review.hire"),
      icon: <BriefcaseIcon />,
      separatorBefore: true,
      onSelect: () => props.onHire(item.referenceId),
    },
    {
      id: "active",
      label: tPeople(item.isActive ? "people.actions.deactivate" : "people.actions.activate"),
      icon: item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />,
      onSelect: () => props.onToggleActive(item),
    },
    {
      id: "delete",
      label: tPeople("people.actions.delete"),
      icon: <Trash2Icon />,
      variant: "destructive" as const,
      separatorBefore: true,
      onSelect: () => props.onDelete(item),
    },
  ]
}

function PersonsMobileList(props: Readonly<PersonsTableProps>) {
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
                <span className="truncate text-sm font-medium">{item.fullName}</span>
                <OrgStatusBadge active={item.isActive} />
              </div>
              <span className="truncate text-xs text-muted-foreground">
                {item.primaryWorkEmail}
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary" className="text-[11px]">
                  {toSafeNumber(item.activeRelationshipCount)} {tPeople("people.text_0c5af593d9")}
                </Badge>
                {item.userId && (
                  <Badge variant="outline" className="text-[11px]">
                    {tPeople("people.text_a7ab824624")}
                  </Badge>
                )}
              </div>
            </div>
          </button>
          <OrgRowActions
            title={item.fullName}
            subtitle={item.primaryWorkEmail}
            items={buildPersonActions(item, props, tPeople)}
          />
        </div>
      ))}
    </div>
  )
}

export function PersonsTable(props: Readonly<PersonsTableProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  if (isMobile) {
    return <PersonsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">{tPeople("people.text_8c41ae8846")}</TableHead>
          <TableHead>{tPeople("people.text_5ef99cda04")}</TableHead>
          <TableHead>{tPeople("people.text_09093c1a58")}</TableHead>
          <TableHead>{tPeople("people.text_b9421782aa")}</TableHead>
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
                  <span className="text-xs text-muted-foreground">{item.workPhone}</span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <Badge variant={item.userId ? "secondary" : "outline"}>
                {tPeople(item.userId ? "people.review.bound" : "people.review.unbound")}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="tabular-nums">
                {toSafeNumber(item.activeRelationshipCount)} {tPeople("people.text_2bb6b986c5")}
              </Badge>
            </TableCell>
            <TableCell>
              <OrgStatusBadge active={item.isActive} />
            </TableCell>
            <TableCell className="pr-6 text-right">
              <OrgRowActions
                title={item.fullName}
                subtitle={item.primaryWorkEmail}
                items={buildPersonActions(item, props, tPeople)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

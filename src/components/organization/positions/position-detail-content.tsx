import {
  CheckCircle2Icon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { PositionDetailResponse } from "@/api/generated/types/PositionDetailResponse"
import {
  PositionIncumbentsTab,
  PositionNodeList,
  PositionReportingChainTab,
  PositionSubtreeTab,
} from "@/components/organization/positions/position-detail-tabs"
import {
  OrgDetailRow,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  formatOrgDate,
  toSafeNumber,
} from "@/lib/organization/org-api-parsers"

export interface PositionDetailContentProps {
  item: PositionDetailResponse | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEdit: (item: PositionDetailResponse) => void
  onToggleActive: (item: PositionDetailResponse) => void
  onDelete: (item: PositionDetailResponse) => void
  onNavigatePosition?: (refId: string) => void
}

function buildPositionRows(item: PositionDetailResponse) {
  const approvalText =
    item.approvalLimit === null
      ? "—"
      : `${item.approvalLimit} ${item.approvalCurrency ?? ""}`.trim()
  return [
    { label: "Code", value: item.code },
    { label: "Title", value: item.title },
    { label: "International title", value: item.intlTitle },
    {
      label: "Legal entity",
      value: `${item.legalEntityName} (${item.legalEntityCode})`,
    },
    { label: "Job", value: `${item.job.name} (${item.job.code})` },
    {
      label: "Job grade",
      value: `${item.jobGrade.name} (${item.jobGrade.code}, Rank ${toSafeNumber(item.jobGrade.rankOrder)})`,
    },
    {
      label: "Cost center",
      value: item.costCenter
        ? `${item.costCenter.code} — ${item.costCenter.name}`
        : "—",
    },
    {
      label: "Reports to",
      value: item.reportsTo
        ? `${item.reportsTo.code} — ${item.reportsTo.title}`
        : "Top-level",
    },
    {
      label: "Dotted line",
      value: item.dottedLine
        ? `${item.dottedLine.code} — ${item.dottedLine.title}`
        : "—",
    },
    { label: "Headcount", value: toSafeNumber(item.headcount) },
    { label: "Approval limit", value: approvalText },
    { label: "Leadership", value: item.isLeadership ? "Yes" : "No" },
    { label: "Status", value: <OrgStatusBadge active={item.isActive} /> },
    {
      label: "Validity",
      value: `${formatOrgDate(item.validFrom)} → ${formatOrgDate(item.validTo)}`,
    },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
  ]
}

function PositionOverviewTab({
  item,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  item: PositionDetailResponse
  onEdit: (item: PositionDetailResponse) => void
  onToggleActive: (item: PositionDetailResponse) => void
  onDelete: (item: PositionDetailResponse) => void
}) {
  const rows = buildPositionRows(item)
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(item)}>
            <PencilIcon />
            Edit
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onToggleActive(item)}>
            {item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
            {item.isActive ? "Deactivate" : "Activate"}
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(item)}>
            <Trash2Icon />
            Delete
          </Button>
        </div>
        <div className="divide-y rounded-lg border px-3">
          {rows.map((row) => (
            <OrgDetailRow key={row.label} label={row.label} value={row.value} />
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}

export function PositionDetailContent(props: PositionDetailContentProps) {
  const { item, isLoading, isError, onRetry } = props
  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title="Could not load position"
        description="Verify your connection or permissions and try again."
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="incumbents">Incumbents</TabsTrigger>
          <TabsTrigger value="reports">
            Direct
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {item.directReports.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="chain">Reporting Chain</TabsTrigger>
          <TabsTrigger value="subtree">Subtree</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <PositionOverviewTab
          item={item}
          onEdit={props.onEdit}
          onToggleActive={props.onToggleActive}
          onDelete={props.onDelete}
        />
      </TabsContent>
      <TabsContent value="incumbents" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <PositionIncumbentsTab refId={item.refId} />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="reports" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <PositionNodeList
            nodes={item.directReports}
            emptyText="No direct report positions assigned."
            onSelect={props.onNavigatePosition}
          />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="chain" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <PositionReportingChainTab
            refId={item.refId}
            onSelect={props.onNavigatePosition}
          />
        </ScrollArea>
      </TabsContent>
      <TabsContent value="subtree" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <PositionSubtreeTab
            refId={item.refId}
            onSelect={props.onNavigatePosition}
          />
        </ScrollArea>
      </TabsContent>
    </Tabs>
  )
}

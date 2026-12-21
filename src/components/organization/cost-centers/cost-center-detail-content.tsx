import {
  CheckCircle2Icon,
  LockIcon,
  LockOpenIcon,
  PencilIcon,
  Trash2Icon,
  XCircleIcon,
} from "lucide-react"
import type { CostCenterDetailResponse } from "@/api/generated/types/CostCenterDetailResponse"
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
import { formatOrgDate } from "@/lib/organization/org-api-parsers"

export interface CostCenterDetailContentProps {
  item: CostCenterDetailResponse | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onEdit: (item: CostCenterDetailResponse) => void
  onTogglePosting: (item: CostCenterDetailResponse) => void
  onToggleActive: (item: CostCenterDetailResponse) => void
  onDelete: (item: CostCenterDetailResponse) => void
  onNavigateChild?: (refId: string) => void
}

function buildOverviewRows(item: CostCenterDetailResponse) {
  return [
    { label: "Code", value: item.code },
    { label: "Name", value: item.name },
    { label: "International name", value: item.intlName },
    {
      label: "Legal entity",
      value: `${item.legalEntityName} (${item.legalEntityCode})`,
    },
    { label: "Status", value: <OrgStatusBadge active={item.isActive} /> },
    {
      label: "Financial posting",
      value: item.isPostingBlocked ? (
        <Badge variant="destructive">Blocked</Badge>
      ) : (
        <Badge variant="secondary">Open</Badge>
      ),
    },
    { label: "Accounting function", value: item.functionType.displayName },
    {
      label: "Financial statement line",
      value: item.functionType.financialStatementLine,
    },
    {
      label: "Direct operating cost",
      value: item.functionType.isDirectOperatingCost ? "Yes" : "No",
    },
    {
      label: "Period-end allocation",
      value: item.functionType.requiresPeriodEndAllocation ? "Required" : "No",
    },
    {
      label: "Parent cost center",
      value: item.parent ? `${item.parent.code} — ${item.parent.name}` : "None",
    },
    {
      label: "Responsible position",
      value: item.responsibleTitle || "Unassigned",
    },
    {
      label: "Validity window",
      value: `${formatOrgDate(item.validFrom)} → ${formatOrgDate(item.validTo)}`,
    },
    { label: "Description", value: item.description || "—" },
    { label: "Created", value: formatOrgDate(item.createdOnUtc) },
  ]
}

function CostCenterOverviewTab({
  item,
  onEdit,
  onTogglePosting,
  onToggleActive,
  onDelete,
}: {
  item: CostCenterDetailResponse
  onEdit: (item: CostCenterDetailResponse) => void
  onTogglePosting: (item: CostCenterDetailResponse) => void
  onToggleActive: (item: CostCenterDetailResponse) => void
  onDelete: (item: CostCenterDetailResponse) => void
}) {
  const rows = buildOverviewRows(item)
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(item)}>
            <PencilIcon />
            Edit
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onTogglePosting(item)}>
            {item.isPostingBlocked ? <LockOpenIcon /> : <LockIcon />}
            {item.isPostingBlocked ? "Unblock posting" : "Block posting"}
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

function CostCenterChildrenTab({
  item,
  onNavigateChild,
}: {
  item: CostCenterDetailResponse
  onNavigateChild?: (refId: string) => void
}) {
  if (item.children.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        No child cost centers under this node.
      </p>
    )
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {item.children.map((child) => (
        <div key={child.refId} className="flex items-center justify-between gap-2 py-3">
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs text-muted-foreground">{child.code}</span>
              <span className="truncate text-sm font-medium">{child.name}</span>
            </div>
            <span className="text-xs text-muted-foreground">{child.intlName}</span>
          </div>
          <div className="flex items-center gap-2">
            <OrgStatusBadge active={child.isActive} />
            {onNavigateChild && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onNavigateChild(child.refId)}>
                Open
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function CostCenterDetailContent(props: CostCenterDetailContentProps) {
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
        title="Could not load cost center"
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
          <TabsTrigger value="children">
            Child Cost Centers
            <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
              {item.children.length}
            </Badge>
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="overview" className="flex min-h-0 flex-1 flex-col">
        <CostCenterOverviewTab
          item={item}
          onEdit={props.onEdit}
          onTogglePosting={props.onTogglePosting}
          onToggleActive={props.onToggleActive}
          onDelete={props.onDelete}
        />
      </TabsContent>
      <TabsContent value="children" className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <CostCenterChildrenTab item={item} onNavigateChild={props.onNavigateChild} />
        </ScrollArea>
      </TabsContent>
    </Tabs>
  )
}

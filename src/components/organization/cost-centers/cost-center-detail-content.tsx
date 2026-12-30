import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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
  OrgDetailSkeleton,
  OrgErrorState,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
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

function buildOverviewRows(item: CostCenterDetailResponse, t: (key: string) => string) {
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
        <Badge variant="destructive">{t("orgUi.costCenters.postingStatus.blocked")}</Badge>
      ) : (
        <Badge variant="secondary">{t("orgUi.costCenters.postingStatus.open")}</Badge>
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
}: Readonly<{
  item: CostCenterDetailResponse
  onEdit: (item: CostCenterDetailResponse) => void
  onTogglePosting: (item: CostCenterDetailResponse) => void
  onToggleActive: (item: CostCenterDetailResponse) => void
  onDelete: (item: CostCenterDetailResponse) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const rows = buildOverviewRows(item, _adminOrgT)
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => onEdit(item)}>
            <PencilIcon />
            {_adminOrgT("organization.text.k5301648dcf", { defaultValue: "Edit" })}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onTogglePosting(item)}>
            {item.isPostingBlocked ? <LockOpenIcon /> : <LockIcon />}
            {item.isPostingBlocked
              ? _adminOrgT("organization.text.k1659440adf", { defaultValue: "Unblock posting" })
              : _adminOrgT("organization.text.kb8fb60b9fa", { defaultValue: "Block posting" })}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onToggleActive(item)}>
            {item.isActive ? <XCircleIcon /> : <CheckCircle2Icon />}
            {item.isActive
              ? _adminOrgT("organization.text.kd65ded9428", { defaultValue: "Deactivate" })
              : _adminOrgT("organization.text.k92ef08325a", { defaultValue: "Activate" })}
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(item)}>
            <Trash2Icon />
            {_adminOrgT("organization.text.kf6fdbe48dc", { defaultValue: "Delete" })}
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
}: Readonly<{
  item: CostCenterDetailResponse
  onNavigateChild?: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (item.children.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        {_adminOrgT("organization.text.kc64a386882", {
          defaultValue: "No child cost centers under this node.",
        })}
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
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onNavigateChild(child.refId)}
              >
                {_adminOrgT("organization.text.kcf9b77061f", { defaultValue: "Open" })}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function CostCenterDetailContent(props: Readonly<CostCenterDetailContentProps>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const { item, isLoading, isError, onRetry } = props
  if (isLoading) {
    return <OrgDetailSkeleton tabs={2} rows={8} />
  }
  if (isError || !item) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kb413e1661b", {
          defaultValue: "Could not load cost center",
        })}
        description={_adminOrgT("organization.text.k04b28b8b42", {
          defaultValue: "Verify your connection or permissions and try again.",
        })}
        onRetry={onRetry}
      />
    )
  }

  return (
    <Tabs defaultValue="overview" className="flex min-h-0 flex-1 flex-col gap-0">
      <div className="border-b px-4 py-2">
        <TabsList>
          <TabsTrigger value="overview">
            {_adminOrgT("organization.text.k0efc2e6be4", { defaultValue: "Overview" })}
          </TabsTrigger>
          <TabsTrigger value="children">
            {_adminOrgT("organization.text.k3ece1f63f5", { defaultValue: "Child Cost Centers" })}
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

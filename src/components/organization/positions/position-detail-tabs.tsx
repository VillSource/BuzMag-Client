import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type { PositionNodeResponse } from "@/api/generated/types/PositionNodeResponse"
import {
  OrgErrorState,
  OrgNodeListSkeleton,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"
import { WorkerStatusBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  useOrgPositionReportingChainQuery,
  useOrgPositionSubtreeQuery,
} from "@/hooks/use-org-positions"
import { usePeoplePositionIncumbentsQuery } from "@/hooks/use-people-reporting"
import { formatPeopleDate, toSafeNumber } from "@/lib/people/people-api-parsers"

export function PositionNodeList({
  nodes,
  emptyText,
  onSelect,
}: Readonly<{
  nodes: PositionNodeResponse[]
  emptyText: string
  onSelect?: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  if (nodes.length === 0) {
    return <p className="p-4 text-sm text-muted-foreground">{emptyText}</p>
  }
  return (
    <div className="flex flex-col divide-y px-4">
      {nodes.map((node) => (
        <div key={node.refId} className="flex items-center justify-between gap-2 py-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs text-muted-foreground">{node.code}</span>
              <span className="truncate text-sm font-medium">{node.title}</span>
              <Badge variant="secondary" className="text-[11px]">
                {node.jobGradeCode}
              </Badge>
            </div>
            <span className="truncate text-xs text-muted-foreground">{node.intlTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <OrgStatusBadge active={node.isActive} />
            {onSelect && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onSelect(node.refId)}>
                {_adminOrgT("organization.text.kcf9b77061f", { defaultValue: "Open" })}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function PositionReportingChainTab({
  refId,
  onSelect,
}: Readonly<{
  refId: string
  onSelect?: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const query = useOrgPositionReportingChainQuery(refId)
  if (query.isLoading) {
    return <OrgNodeListSkeleton rows={3} />
  }
  if (query.isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kd80b38226b", {
          defaultValue: "Could not load reporting chain",
        })}
        description={_adminOrgT("organization.text.kf0fa27a7c6", {
          defaultValue: "Retry to load the upward chain of command.",
        })}
        onRetry={() => void query.refetch()}
      />
    )
  }
  return (
    <PositionNodeList
      nodes={query.data ?? []}
      emptyText={_adminOrgT("orgUi.positions.reportingChain.empty")}
      onSelect={onSelect}
    />
  )
}

export function PositionSubtreeTab({
  refId,
  onSelect,
}: Readonly<{
  refId: string
  onSelect?: (refId: string) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const query = useOrgPositionSubtreeQuery(refId)
  if (query.isLoading) {
    return <OrgNodeListSkeleton rows={3} />
  }
  if (query.isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.kd82c1e76e2", {
          defaultValue: "Could not load subordinate subtree",
        })}
        description={_adminOrgT("organization.text.kc6c1585517", {
          defaultValue: "Retry to load positions reporting beneath this seat.",
        })}
        onRetry={() => void query.refetch()}
      />
    )
  }
  return (
    <PositionNodeList
      nodes={query.data ?? []}
      emptyText={_adminOrgT("orgUi.positions.subtree.empty")}
      onSelect={onSelect}
    />
  )
}

export function PositionIncumbentsTab({ refId }: Readonly<{ refId: string }>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  const navigate = useNavigate()
  const [includeActing, setIncludeActing] = React.useState(true)
  const query = usePeoplePositionIncumbentsQuery(refId, includeActing)

  if (query.isLoading) {
    return <OrgNodeListSkeleton rows={3} />
  }

  if (query.isError) {
    return (
      <OrgErrorState
        title={_adminOrgT("organization.text.k7a4438439a", {
          defaultValue: "Could not load position incumbents",
        })}
        description={_adminOrgT("organization.text.k9bac29b3d3", {
          defaultValue: "Retry to load workers currently assigned to this position.",
        })}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const items = query.data ?? []

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <span className="text-xs text-muted-foreground">
          {_adminOrgT(
            items.length === 1
              ? "orgUi.positions.incumbents.countOne"
              : "orgUi.positions.incumbents.countOther",
            { count: items.length }
          )}
        </span>
        <label className="flex items-center gap-2 text-xs">
          <Checkbox checked={includeActing} onCheckedChange={(c) => setIncludeActing(Boolean(c))} />
          {_adminOrgT("organization.text.ke109b5f4f1", {
            defaultValue: "Include acting / secondary",
          })}
        </label>
      </div>
      {items.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          {_adminOrgT("organization.text.k2abba04d0e", {
            defaultValue: "This position seat is currently vacant.",
          })}
        </p>
      ) : (
        <div className="flex flex-col divide-y px-4">
          {items.map((inc) => (
            <div
              key={inc.positionAssignmentRefId}
              className="flex items-center justify-between gap-2 py-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs text-muted-foreground">
                    {inc.worker.workerCode}
                  </span>
                  <span className="truncate text-sm font-medium">{inc.worker.fullName}</span>
                  <Badge variant="outline" className="text-[11px]">
                    {inc.assignmentType}
                  </Badge>
                  <Badge variant="secondary" className="tabular-nums text-[11px]">
                    {_adminOrgT("orgUi.positions.incumbents.fteBadge", {
                      percentage: toSafeNumber(inc.ftePercentage),
                    })}
                  </Badge>
                  <WorkerStatusBadge status={inc.worker.status} />
                </div>
                <span className="truncate text-xs text-muted-foreground">
                  {inc.worker.primaryWorkEmail} ·{" "}
                  {_adminOrgT("orgUi.positions.incumbents.sinceDate", {
                    date: formatPeopleDate(inc.effectiveFrom),
                  })}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  void navigate({
                    to: "/people/workers/$refId",
                    params: { refId: inc.worker.workRelationshipRefId },
                  })
                }
              >
                {_adminOrgT("organization.text.kb9ca163d91", { defaultValue: "Open worker" })}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

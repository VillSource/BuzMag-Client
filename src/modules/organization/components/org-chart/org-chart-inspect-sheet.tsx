import { Can } from '@casl/react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUp,
  ChevronRight,
  Crosshair,
  Crown,
  ExternalLink,
  FolderPlus,
  GitBranch,
  Link2Off,
  Move,
  Network,
  Pencil,
  Power,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { getOrganizationUnitQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnit';
import { getOrganizationUnitLeadershipChainQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnitLeadershipChain';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionReportingChainQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionReportingChain';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { InfoRow, StatusPill } from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { cn } from '@/core/utils/cn';
import { OrgChartText, SAFE_BREAK_CLASS } from '@/modules/organization/components/org-chart/org-chart-text';
import { PositionEmployeePlaceholder } from '@/modules/organization/components/org-chart/position-employee-placeholder';
import { emptyToNull, OrgCopyLinkButton } from '@/modules/organization/components/org-form-helpers';
import { scopedQueryOptions, type OrgTenantScope } from '@/modules/organization/hooks/use-org-query';
import type { OrgChartDeleteTarget } from '@/modules/organization/types/org-chart.types';

interface OrgChartInspectSheetProps {
  scope: OrgTenantScope;
  inspectId: string;
  inspectKind: 'ou' | 'position' | null;
  ouSummaryMap: ReadonlyMap<string, OrganizationUnitSummaryResponse>;
  costCenterMap: ReadonlyMap<string, CostCenterSummaryResponse>;
  allPositions: readonly PositionSummaryResponse[];
  positionDetailsMap: ReadonlyMap<string, PositionDetailResponse>;
  vacancyMap: ReadonlyMap<string, PositionVacancyResponse>;
  nonPoolManagerOptions: readonly PositionSummaryResponse[];
  onClose: () => void;
  onCopyDeepLink: () => void;
  onInspectOu: (refId: string) => void;
  onFocusOu: (refId: string) => void;
  onInspectPosition: (refId: string) => void;
  onEditOu: (refId: string) => void;
  onMoveOu: (refId: string) => void;
  onCreateChildOu: (parentOuRefId: string, legalEntityRefId: string | null) => void;
  onCreatePositionInOu: (ouRefId: string, legalEntityRefId: string | null) => void;
  onAssignOuManager: (ouRefId: string, managerRefId: string | null) => void;
  onToggleOuActive: (ouRefId: string, currentlyActive: boolean) => void;
  onEditPosition: (refId: string) => void;
  onMovePositionReporting: (refId: string) => void;
  onCreateDirectReport: (
    managerPosRefId: string,
    orgUnitRefId: string | null,
    legalEntityRefId: string,
  ) => void;
  onUnlinkDottedLine: (positionRefId: string) => void;
  onTogglePositionActive: (positionRefId: string, currentlyActive: boolean) => void;
  onRequestDelete: (target: OrgChartDeleteTarget) => void;
  onOpenInDirectory: (kind: 'ou' | 'position', refId: string) => void;
}

export function OrgChartInspectSheet({
  scope,
  inspectId,
  inspectKind,
  ouSummaryMap,
  costCenterMap,
  allPositions,
  positionDetailsMap,
  vacancyMap,
  nonPoolManagerOptions,
  onClose,
  onCopyDeepLink,
  onInspectOu,
  onFocusOu,
  onInspectPosition,
  onEditOu,
  onMoveOu,
  onCreateChildOu,
  onCreatePositionInOu,
  onAssignOuManager,
  onToggleOuActive,
  onEditPosition,
  onMovePositionReporting,
  onCreateDirectReport,
  onUnlinkDottedLine,
  onTogglePositionActive,
  onRequestDelete,
  onOpenInDirectory,
}: OrgChartInspectSheetProps) {
  const isOu = inspectKind === 'ou' && Boolean(inspectId);
  const isPosition = inspectKind === 'position' && Boolean(inspectId);

  const ouDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getOrganizationUnitQueryOptions({ path: { refId: inspectId } })),
    enabled: isOu,
  });

  const ouLeadershipQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitLeadershipChainQueryOptions({ path: { refId: inspectId } }),
    ),
    enabled: isOu,
  });

  const posDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: inspectId } })),
    enabled: isPosition,
  });

  const posChainQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionReportingChainQueryOptions({ path: { refId: inspectId } }),
    ),
    enabled: isPosition,
  });

  const ouDetail = ouDetailQuery.data;
  const posDetail = posDetailQuery.data;

  const containedPositions = isOu
    ? allPositions.filter((pos) => pos.orgUnitRefId === inspectId)
    : [];

  const title = isOu
    ? (ouDetail?.name ?? 'Organization Unit')
    : (posDetail?.title ?? 'Position');
  const subtitle = isOu
    ? ouDetail
      ? `${ouDetail.code} · ${ouDetail.intlName}`
      : 'Loading organization unit…'
    : posDetail
      ? `${posDetail.code} · ${posDetail.intlTitle}`
      : 'Loading position…';

  return (
    <Sheet open={Boolean(inspectId && inspectKind)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border/70 px-6 py-4">
          <SheetTitle className="flex min-w-0 items-start gap-2">
            {isOu ? (
              <Network className="mt-0.5 size-4 shrink-0 text-primary" />
            ) : (
              <UserCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            )}
            <OrgChartText text={title} lines={2} tooltipThreshold={40} className="flex-1" />
          </SheetTitle>
          <SheetDescription className={cn('line-clamp-2', SAFE_BREAK_CLASS)}>
            {subtitle}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4">
          {isOu ? (
            ouDetailQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-44 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            ) : ouDetail ? (
              <div className="space-y-5">
                {/* Actions Bar */}
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onFocusOu(ouDetail.refId)}
                  >
                    <Crosshair className="size-3.5" />
                    Focus in Chart
                  </Button>
                  <Can I="update" a="OrganizationUnit">
                    <Button size="sm" variant="outline" onClick={() => onEditOu(ouDetail.refId)}>
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => onMoveOu(ouDetail.refId)}>
                      <Move className="size-3.5" />
                      Move Parent
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onToggleOuActive(ouDetail.refId, ouDetail.isActive)}
                    >
                      <Power className="size-3.5" />
                      {ouDetail.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </Can>
                  <Can I="create" a="OrganizationUnit">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onCreateChildOu(ouDetail.refId, ouDetail.legalEntityRefId)}
                    >
                      <FolderPlus className="size-3.5" />
                      + Child OU
                    </Button>
                  </Can>
                  <Can I="create" a="Position">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onCreatePositionInOu(ouDetail.refId, ouDetail.legalEntityRefId)
                      }
                    >
                      <UserPlus className="size-3.5" />
                      + Position
                    </Button>
                  </Can>
                  <Can I="delete" a="OrganizationUnit">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() =>
                        onRequestDelete({
                          kind: 'ou',
                          refId: ouDetail.refId,
                          code: ouDetail.code,
                          name: ouDetail.name,
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </Can>
                </div>

                {/* OU Core Info */}
                <div className="space-y-1 rounded-xl border border-border/75 p-3">
                  <InfoRow
                    label="Status"
                    value={<StatusPill status={ouDetail.isActive ? 'Active' : 'Inactive'} />}
                  />
                  <InfoRow
                    label="Unit Type"
                    value={`${ouDetail.type.code} · ${ouDetail.type.name} (L${String(ouDetail.type.level)})`}
                  />
                  <InfoRow
                    label="Parent OU"
                    value={
                      ouDetail.parentRefId ? (
                        <button
                          type="button"
                          onClick={() => onInspectOu(ouDetail.parentRefId!)}
                          className={cn(
                            'text-left font-medium text-primary hover:underline',
                            SAFE_BREAK_CLASS,
                          )}
                        >
                          {ouDetail.parentCode ?? ''} · {ouDetail.parentName ?? ''}
                        </button>
                      ) : (
                        'Root Unit'
                      )
                    }
                  />
                  <InfoRow
                    label="Default Cost Center"
                    value={
                      ouDetail.costCenterRefId
                        ? (() => {
                            const cc = costCenterMap.get(ouDetail.costCenterRefId);
                            return cc ? `${cc.code} · ${cc.name}` : ouDetail.costCenterRefId;
                          })()
                        : '—'
                    }
                  />
                  <InfoRow
                    label="Manager Position"
                    value={
                      ouDetail.managerRefId ? (
                        <button
                          type="button"
                          onClick={() => onInspectPosition(ouDetail.managerRefId!)}
                          className={cn(
                            'text-left font-medium text-primary hover:underline',
                            SAFE_BREAK_CLASS,
                          )}
                        >
                          {ouDetail.managerCode ?? ''} · {ouDetail.managerTitle ?? ''}
                        </button>
                      ) : (
                        'Vacant'
                      )
                    }
                  />
                  <InfoRow label="Hierarchy Depth" value={String(ouDetail.depth)} />
                  {ouDetail.description ? (
                    <InfoRow
                      label="Description"
                      value={<span className={SAFE_BREAK_CLASS}>{ouDetail.description}</span>}
                    />
                  ) : null}
                </div>

                {/* Assign Manager Position */}
                <Can I="update" a="OrganizationUnit">
                  <div className="space-y-2 rounded-xl border border-border/75 p-3">
                    <p className="text-xs font-semibold text-foreground">
                      Assign Manager Position (Non-Pool Only)
                    </p>
                    <Select
                      value={ouDetail.managerRefId ?? ''}
                      onChange={(e) =>
                        onAssignOuManager(ouDetail.refId, emptyToNull(e.target.value))
                      }
                    >
                      <option value="">Vacant (No Manager)</option>
                      {nonPoolManagerOptions.map((pos) => (
                        <option key={pos.refId} value={pos.refId}>
                          {pos.code} · {pos.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                </Can>

                {/* Contained Positions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Contained Positions ({containedPositions.length})
                    </h3>
                  </div>
                  {containedPositions.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3 text-xs text-muted-foreground">
                      No positions belong to this organization unit yet.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {containedPositions.map((pos) => {
                        const posDetailCached = positionDetailsMap.get(pos.refId);
                        return (
                          <button
                            key={pos.refId}
                            type="button"
                            onClick={() => onInspectPosition(pos.refId)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/75 bg-card px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-muted/35"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                {pos.isLeadership ? (
                                  <Crown className="size-3 shrink-0 text-warning" />
                                ) : null}
                                <span className="font-mono text-xs font-semibold text-foreground">
                                  {pos.code}
                                </span>
                                <span className="truncate text-xs font-medium text-foreground">
                                  {pos.title}
                                </span>
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {pos.jobCode} · {pos.jobGradeCode} · HC {String(pos.headcount)}
                                {posDetailCached?.dottedLine
                                  ? ` · Dotted → ${posDetailCached.dottedLine.code}`
                                  : ''}
                              </div>
                            </div>
                            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Leadership Chain */}
                {ouLeadershipQuery.data && (ouLeadershipQuery.data.chain ?? []).length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Leadership Chain
                    </h3>
                    <div className="space-y-1.5">
                      {ouLeadershipQuery.data.chain.map((node) => (
                        <button
                          key={node.ouRefId}
                          type="button"
                          onClick={() => onInspectOu(node.ouRefId)}
                          className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-muted/35"
                        >
                          <span className={cn('font-medium text-foreground', SAFE_BREAK_CLASS)}>
                            {node.ouCode} · {node.ouName}
                          </span>
                          <span className="max-w-[40%] shrink-0 truncate text-muted-foreground">
                            {node.managerTitle ?? 'Vacant'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null
          ) : isPosition ? (
            posDetailQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-44 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            ) : posDetail ? (
              <div className="space-y-5">
                {/* Actions Bar */}
                <div className="flex flex-wrap gap-1.5">
                  <Can I="update" a="Position">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEditPosition(posDetail.refId)}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onMovePositionReporting(posDetail.refId)}
                    >
                      <GitBranch className="size-3.5" />
                      Move Reporting Line
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onTogglePositionActive(posDetail.refId, posDetail.isActive)
                      }
                    >
                      <Power className="size-3.5" />
                      {posDetail.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </Can>
                  <Can I="create" a="Position">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onCreateDirectReport(
                          posDetail.refId,
                          posDetail.orgUnitRefId,
                          posDetail.legalEntityRefId,
                        )
                      }
                    >
                      <UserPlus className="size-3.5" />
                      + Direct Report
                    </Button>
                  </Can>
                  <Can I="delete" a="Position">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() =>
                        onRequestDelete({
                          kind: 'position',
                          refId: posDetail.refId,
                          code: posDetail.code,
                          name: posDetail.title,
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </Can>
                </div>

                {/* Reporting Lines Overview */}
                <div className="space-y-2 rounded-xl border border-border/75 bg-muted/20 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Reporting Lines</span>
                    <Badge variant="default" className="text-[10px]">
                      Primary Position
                    </Badge>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="min-w-0 rounded-lg border border-border/70 bg-card p-2.5">
                      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        Primary Reports To
                      </div>
                      {posDetail.reportsTo ? (
                        <button
                          type="button"
                          onClick={() => onInspectPosition(posDetail.reportsTo!.refId)}
                          className={cn(
                            'mt-1 block w-full text-left text-xs font-medium text-primary hover:underline',
                            SAFE_BREAK_CLASS,
                          )}
                        >
                          {posDetail.reportsTo.code} · {posDetail.reportsTo.title}
                        </button>
                      ) : (
                        <div className="mt-1 text-xs text-muted-foreground">Top-level in OU</div>
                      )}
                    </div>

                    <div className="min-w-0 rounded-lg border border-dashed border-primary/45 bg-card p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                          Dotted-Line Manager
                        </span>
                        {posDetail.dottedLine ? (
                          <Can I="update" a="Position">
                            <button
                              type="button"
                              onClick={() => onUnlinkDottedLine(posDetail.refId)}
                              title="Unlink dotted line"
                              className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Link2Off className="size-3" />
                            </button>
                          </Can>
                        ) : null}
                      </div>
                      {posDetail.dottedLine ? (
                        <button
                          type="button"
                          onClick={() => onInspectPosition(posDetail.dottedLine!.refId)}
                          className={cn(
                            'mt-1 block w-full text-left text-xs font-medium text-primary hover:underline',
                            SAFE_BREAK_CLASS,
                          )}
                        >
                          {posDetail.dottedLine.code} · {posDetail.dottedLine.title}
                        </button>
                      ) : (
                        <div className="mt-1 text-xs text-muted-foreground">None configured</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Employee Assignment Placeholder */}
                <PositionEmployeePlaceholder
                  variant="detailed"
                  data={{
                    headcount: Number(posDetail.headcount) || 1,
                    filledCount: vacancyMap.get(posDetail.refId)
                      ? Number(vacancyMap.get(posDetail.refId)!.filledCount)
                      : null,
                    vacancyCount: vacancyMap.get(posDetail.refId)
                      ? Number(vacancyMap.get(posDetail.refId)!.vacancyCount)
                      : null,
                    isVacant: vacancyMap.get(posDetail.refId)?.isVacant ?? null,
                    assignedEmployees: [],
                  }}
                />

                {/* Core Position Info */}
                <div className="space-y-1 rounded-xl border border-border/75 p-3">
                  <InfoRow
                    label="Status"
                    value={<StatusPill status={posDetail.isActive ? 'Active' : 'Inactive'} />}
                  />
                  <InfoRow label="Legal Entity" value={posDetail.legalEntityName} />
                  <InfoRow
                    label="Organization Unit"
                    value={
                      posDetail.orgUnitRefId ? (
                        <button
                          type="button"
                          onClick={() => onInspectOu(posDetail.orgUnitRefId!)}
                          className={cn(
                            'text-left font-medium text-primary hover:underline',
                            SAFE_BREAK_CLASS,
                          )}
                        >
                          {(() => {
                            const ou = ouSummaryMap.get(posDetail.orgUnitRefId);
                            return ou ? `${ou.code} · ${ou.name}` : posDetail.orgUnitRefId;
                          })()}
                        </button>
                      ) : (
                        'Unassigned'
                      )
                    }
                  />
                  <InfoRow label="Job" value={`${posDetail.job.code} · ${posDetail.job.name}`} />
                  <InfoRow
                    label="Job Grade"
                    value={`${posDetail.jobGrade.code} · ${posDetail.jobGrade.name}`}
                  />
                  <InfoRow
                    label="Cost Center"
                    value={
                      posDetail.costCenter
                        ? `${posDetail.costCenter.code} · ${posDetail.costCenter.name}`
                        : 'Inherit from OU'
                    }
                  />
                  <InfoRow
                    label="Leadership"
                    value={posDetail.isLeadership ? 'Yes' : 'No'}
                  />
                  {posDetail.approvalLimit !== null && posDetail.approvalLimit !== undefined ? (
                    <InfoRow
                      label="Approval Limit"
                      value={`${String(posDetail.approvalLimit)} ${posDetail.approvalCurrency ?? ''}`.trim()}
                    />
                  ) : null}
                  {posDetail.description ? (
                    <InfoRow
                      label="Description"
                      value={<span className={SAFE_BREAK_CLASS}>{posDetail.description}</span>}
                    />
                  ) : null}
                </div>

                {/* Direct Reports */}
                {posDetail.directReports.length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Direct Reports ({posDetail.directReports.length})
                    </h3>
                    <div className="space-y-1.5">
                      {posDetail.directReports.map((sub) => (
                        <button
                          key={sub.refId}
                          type="button"
                          onClick={() => onInspectPosition(sub.refId)}
                          className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left text-xs transition-colors hover:border-primary/50 hover:bg-muted/35"
                        >
                          <span className={cn('font-medium text-foreground', SAFE_BREAK_CLASS)}>
                            <span className="font-mono">{sub.code}</span> · {sub.title}
                          </span>
                          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Upward Reporting Chain */}
                {posChainQuery.data && posChainQuery.data.length > 0 ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Upward Reporting Chain
                    </h3>
                    <div className="flex flex-col">
                      {posChainQuery.data.map((node, index) => {
                        const isCurrent = node.refId === posDetail.refId;
                        return (
                          <div key={node.refId}>
                            {index > 0 ? (
                              <div className="flex justify-center py-0.5" aria-hidden="true">
                                <ArrowUp className="size-3 text-muted-foreground" />
                              </div>
                            ) : null}
                            <button
                              type="button"
                              disabled={isCurrent}
                              onClick={() => onInspectPosition(node.refId)}
                              className={cn(
                                'flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs',
                                isCurrent
                                  ? 'border-primary/50 bg-primary/5 font-semibold'
                                  : 'border-border/70 bg-card hover:bg-muted/35',
                              )}
                            >
                              <span className={SAFE_BREAK_CLASS}>
                                <span className="font-mono">{node.code}</span> · {node.title}
                              </span>
                              <Badge variant="outline" className="shrink-0 text-[10px]">
                                {node.jobGradeCode}
                              </Badge>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null
          ) : null}
        </ScrollArea>

        {(ouDetail || posDetail) && inspectKind ? (
          <SheetFooter className="border-t border-border/70 px-6 py-3">
            <div className="flex w-full flex-wrap items-center gap-2">
              <OrgCopyLinkButton variant="ghost" label="Link" onClick={onCopyDeepLink} />
              <Button
                size="sm"
                variant="outline"
                onClick={() => onOpenInDirectory(inspectKind, inspectId)}
              >
                <ExternalLink className="size-3.5" />
                <span>{inspectKind === 'ou' ? 'OU Directory' : 'Positions Directory'}</span>
              </Button>
              <Button size="sm" variant="ghost" className="ml-auto" onClick={onClose}>
                Close
              </Button>
            </div>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

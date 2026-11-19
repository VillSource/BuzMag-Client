import { Can } from '@casl/react';
import {
  ArrowUp,
  ChevronRight,
  GitBranch,
  Link2Off,
  Pencil,
  Power,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { GetPositionReportingChainStatus200 } from '@/core/api/generated/types/positions/GetPositionReportingChain';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import { CodeEditorField } from '@/core/components/code-editor';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { InfoRow, StatusPill } from '@/core/components/ui/page-kit';
import { Skeleton } from '@/core/components/ui/skeleton';
import { cn } from '@/core/utils/cn';
import {
  InspectActionBar,
  InspectEmptyBox,
  InspectEntityLink,
  InspectInfoCard,
  InspectSection,
} from '@/modules/organization/components/inspect/org-inspect-primitives';
import { SAFE_BREAK_CLASS } from '@/modules/organization/components/org-chart/org-chart-text';
import { PositionEmployeePlaceholder } from '@/modules/organization/components/org-chart/position-employee-placeholder';

export interface PositionInspectActions {
  onEdit?: (detail: PositionDetailResponse) => void;
  onMoveReporting?: (detail: PositionDetailResponse) => void;
  onToggleActive?: (refId: string, currentlyActive: boolean) => void;
  onCreateDirectReport?: (
    managerPosRefId: string,
    orgUnitRefId: string | null,
    legalEntityRefId: string,
  ) => void;
  onUnlinkDottedLine?: (positionRefId: string) => void;
  onDelete?: (detail: PositionDetailResponse) => void;
}

export interface PositionInspectViewProps {
  detail: PositionDetailResponse;
  /** Optional OU lookup map (accepts either full summaries or pre-formatted label strings). */
  ouSummaryMap?: ReadonlyMap<string, OrganizationUnitSummaryResponse>;
  ouNameMap?: ReadonlyMap<string, string>;
  /** Optional vacancy metrics for the PositionEmployeePlaceholder card. */
  vacancy?: PositionVacancyResponse | null;
  reportingChain?: GetPositionReportingChainStatus200;
  isChainLoading?: boolean;
  isChainError?: boolean;
  onRetryChain?: () => void;
  onInspectOu?: (refId: string) => void;
  onInspectPosition?: (refId: string) => void;
  actions?: PositionInspectActions;
  /** When true, renders the read-only Monaco JSON payload viewer at the bottom. */
  showJsonPayload?: boolean;
}

/** Pure presentational view for inspecting a Position record. */
export function PositionInspectView({
  detail,
  ouSummaryMap,
  ouNameMap,
  vacancy,
  reportingChain,
  isChainLoading = false,
  isChainError = false,
  onRetryChain,
  onInspectOu,
  onInspectPosition,
  actions,
  showJsonPayload = false,
}: PositionInspectViewProps) {
  const hasTopActions = Boolean(
    actions?.onEdit ||
      actions?.onMoveReporting ||
      actions?.onToggleActive ||
      actions?.onCreateDirectReport ||
      actions?.onDelete,
  );

  const ouLabel = detail.orgUnitRefId
    ? (() => {
        const named = ouNameMap?.get(detail.orgUnitRefId);
        if (named) return named;
        const ou = ouSummaryMap?.get(detail.orgUnitRefId);
        return ou ? `${ou.code} · ${ou.name}` : detail.orgUnitRefId;
      })()
    : null;

  const headcountNum = Number(detail.headcount) || 1;

  return (
    <div className="space-y-5">
      {hasTopActions ? (
        <InspectActionBar>
          <Can I="update" a="Position">
            {actions?.onEdit ? (
              <Button size="sm" variant="outline" onClick={() => actions.onEdit!(detail)}>
                <Pencil className="size-3.5" />
                Edit
              </Button>
            ) : null}
            {actions?.onMoveReporting ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => actions.onMoveReporting!(detail)}
              >
                <GitBranch className="size-3.5" />
                Move Reporting Line
              </Button>
            ) : null}
            {actions?.onToggleActive ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => actions.onToggleActive!(detail.refId, detail.isActive)}
              >
                <Power className="size-3.5" />
                {detail.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            ) : null}
          </Can>

          {actions?.onCreateDirectReport ? (
            <Can I="create" a="Position">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  actions.onCreateDirectReport!(
                    detail.refId,
                    detail.orgUnitRefId,
                    detail.legalEntityRefId,
                  )
                }
              >
                <UserPlus className="size-3.5" />
                + Direct Report
              </Button>
            </Can>
          ) : null}

          {actions?.onDelete ? (
            <Can I="delete" a="Position">
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() => actions.onDelete!(detail)}
              >
                <Trash2 className="size-3.5" />
                Delete
              </Button>
            </Can>
          ) : null}
        </InspectActionBar>
      ) : null}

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
            {detail.reportsTo ? (
              <InspectEntityLink
                label={`${detail.reportsTo.code} · ${detail.reportsTo.title}`}
                onClick={
                  onInspectPosition
                    ? () => onInspectPosition(detail.reportsTo!.refId)
                    : undefined
                }
                className="mt-1 block w-full text-xs"
              />
            ) : (
              <div className="mt-1 text-xs text-muted-foreground">Top-level in OU</div>
            )}
          </div>

          <div className="min-w-0 rounded-lg border border-dashed border-primary/45 bg-card p-2.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
                Dotted-Line Manager
              </span>
              {detail.dottedLine && actions?.onUnlinkDottedLine ? (
                <Can I="update" a="Position">
                  <button
                    type="button"
                    onClick={() => actions.onUnlinkDottedLine!(detail.refId)}
                    title="Unlink dotted line"
                    className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Link2Off className="size-3" />
                  </button>
                </Can>
              ) : null}
            </div>
            {detail.dottedLine ? (
              <InspectEntityLink
                label={`${detail.dottedLine.code} · ${detail.dottedLine.title}`}
                onClick={
                  onInspectPosition
                    ? () => onInspectPosition(detail.dottedLine!.refId)
                    : undefined
                }
                className="mt-1 block w-full text-xs"
              />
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
          headcount: headcountNum,
          filledCount: vacancy ? Number(vacancy.filledCount) : null,
          vacancyCount: vacancy ? Number(vacancy.vacancyCount) : null,
          isVacant: vacancy?.isVacant ?? null,
          assignedEmployees: [],
        }}
      />

      {/* Core Position Info */}
      <InspectInfoCard>
        <InfoRow
          label="Status"
          value={<StatusPill status={detail.isActive ? 'Active' : 'Inactive'} />}
        />
        <InfoRow label="Legal Entity" value={detail.legalEntityName} />
        <InfoRow
          label="Organization Unit"
          value={
            detail.orgUnitRefId && ouLabel ? (
              <InspectEntityLink
                label={ouLabel}
                onClick={onInspectOu ? () => onInspectOu(detail.orgUnitRefId!) : undefined}
              />
            ) : (
              'Unassigned'
            )
          }
        />
        <InfoRow label="Job" value={`${detail.job.code} · ${detail.job.name}`} />
        <InfoRow label="Job Grade" value={`${detail.jobGrade.code} · ${detail.jobGrade.name}`} />
        <InfoRow
          label="Cost Center"
          value={
            detail.costCenter
              ? `${detail.costCenter.code} · ${detail.costCenter.name}`
              : 'Inherit from OU'
          }
        />
        <InfoRow
          label="Headcount"
          value={headcountNum > 1 ? `${String(detail.headcount)} (Pool)` : String(detail.headcount)}
        />
        <InfoRow label="Leadership" value={detail.isLeadership ? 'Yes' : 'No'} />
        {detail.approvalLimit !== null && detail.approvalLimit !== undefined ? (
          <InfoRow
            label="Approval Limit"
            value={`${String(detail.approvalLimit)} ${detail.approvalCurrency ?? ''}`.trim()}
          />
        ) : null}
        {detail.description ? (
          <InfoRow
            label="Description"
            value={<span className={SAFE_BREAK_CLASS}>{detail.description}</span>}
          />
        ) : null}
      </InspectInfoCard>

      {/* Direct Reports */}
      {detail.directReports.length > 0 ? (
        <InspectSection title="Direct Reports" count={detail.directReports.length}>
          <div className="space-y-1.5">
            {detail.directReports.map((sub) =>
              onInspectPosition ? (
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
              ) : (
                <div
                  key={sub.refId}
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left text-xs"
                >
                  <span className={cn('font-medium text-foreground', SAFE_BREAK_CLASS)}>
                    <span className="font-mono">{sub.code}</span> · {sub.title}
                  </span>
                </div>
              ),
            )}
          </div>
        </InspectSection>
      ) : null}

      {/* Upward Reporting Chain */}
      <PositionReportingChainSection
        currentRefId={detail.refId}
        reportingChain={reportingChain}
        isChainLoading={isChainLoading}
        isChainError={isChainError}
        onRetryChain={onRetryChain}
        onInspectPosition={onInspectPosition}
      />

      {showJsonPayload ? (
        <InspectSection title="JSON Payload">
          <CodeEditorField
            value={JSON.stringify(detail, null, 2)}
            onChange={() => {}}
            language="json"
            label="Position JSON"
            modalTitle={`${detail.code} — Position JSON`}
            modalDescription="Read-only JSON representation of the inspected position."
            readOnly
          />
        </InspectSection>
      ) : null}
    </div>
  );
}

function PositionReportingChainSection({
  currentRefId,
  reportingChain,
  isChainLoading,
  isChainError,
  onRetryChain,
  onInspectPosition,
}: {
  currentRefId: string;
  reportingChain?: GetPositionReportingChainStatus200;
  isChainLoading: boolean;
  isChainError: boolean;
  onRetryChain?: () => void;
  onInspectPosition?: (refId: string) => void;
}) {
  const nodes = reportingChain ?? [];

  return (
    <InspectSection
      title="Upward Reporting Chain"
      className="space-y-2.5"
      action={
        !isChainLoading && !isChainError && reportingChain ? (
          <Badge
            variant="outline"
            className="text-[11px] font-normal normal-case tracking-normal tabular"
          >
            {nodes.length} {nodes.length === 1 ? 'level' : 'levels'}
          </Badge>
        ) : null
      }
    >
      {isChainLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : isChainError ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs">
          <span className="text-muted-foreground">Unable to load reporting chain.</span>
          {onRetryChain ? (
            <Button type="button" variant="outline" size="sm" onClick={onRetryChain}>
              Retry
            </Button>
          ) : null}
        </div>
      ) : nodes.length === 0 ? (
        <InspectEmptyBox message="Top-level position — no upward reporting line configured." />
      ) : (
        <div className="flex flex-col">
          {nodes.map((node, index) => {
            const isCurrent = node.refId === currentRefId;
            const isInteractive = !isCurrent && Boolean(onInspectPosition);
            const cardContent = (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-muted px-1.5 text-[10px] font-semibold tabular text-muted-foreground">
                      #{index + 1}
                    </span>
                    <span className="truncate font-mono text-xs font-semibold text-foreground">
                      {node.code}
                    </span>
                    {isCurrent ? (
                      <Badge variant="secondary" className="text-[10px]">
                        Current
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusPill status={node.isActive ? 'Active' : 'Inactive'} />
                    {isInteractive ? (
                      <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    ) : null}
                  </div>
                </div>

                <div>
                  <div className={cn('text-sm font-medium text-foreground', SAFE_BREAK_CLASS)}>
                    {node.title}
                  </div>
                  {node.intlTitle && node.intlTitle !== node.title ? (
                    <div className={cn('text-xs text-muted-foreground', SAFE_BREAK_CLASS)}>
                      {node.intlTitle}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className="text-[11px] font-normal">
                    {node.jobGradeCode} · Rank {String(node.jobGradeRankOrder)}
                  </Badge>
                  {node.isLeadership ? (
                    <Badge variant="secondary" className="text-[11px]">
                      Leadership
                    </Badge>
                  ) : null}
                </div>
              </div>
            );

            return (
              <div key={node.refId}>
                {index > 0 ? (
                  <div className="flex justify-center py-0.5" aria-hidden="true">
                    <div className="flex flex-col items-center text-muted-foreground/80">
                      <span className="h-2 w-px bg-border" />
                      <ArrowUp className="size-3" />
                      <span className="h-2 w-px bg-border" />
                    </div>
                  </div>
                ) : null}
                {isCurrent ? (
                  <div className="rounded-xl border border-primary/45 bg-primary/5 p-3 shadow-xs">
                    {cardContent}
                  </div>
                ) : isInteractive ? (
                  <button
                    type="button"
                    onClick={() => onInspectPosition!(node.refId)}
                    className={cn(
                      'group block w-full rounded-xl border border-border/75 bg-card p-3 text-left shadow-xs transition-colors',
                      'hover:border-primary/50 hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                    )}
                  >
                    {cardContent}
                  </button>
                ) : (
                  <div className="rounded-xl border border-border/75 bg-card p-3 text-left shadow-xs">
                    {cardContent}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </InspectSection>
  );
}

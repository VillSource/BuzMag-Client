import { Can } from '@casl/react';
import {
  ChevronRight,
  Crosshair,
  Crown,
  FolderPlus,
  Move,
  Pencil,
  Power,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { OrganizationUnitDetailResponse } from '@/core/api/generated/types/OrganizationUnitDetailResponse';
import type { OrganizationUnitLeadershipChainResponse } from '@/core/api/generated/types/OrganizationUnitLeadershipChainResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { Button } from '@/core/components/ui/button';
import { InfoRow, StatusPill } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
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
import { emptyToNull } from '@/modules/organization/components/org-form-helpers';

export interface OuInspectActions {
  onFocusInChart?: (refId: string) => void;
  onEdit?: (detail: OrganizationUnitDetailResponse) => void;
  onMove?: (detail: OrganizationUnitDetailResponse) => void;
  onToggleActive?: (refId: string, currentlyActive: boolean) => void;
  onCreateChildOu?: (parentOuRefId: string, legalEntityRefId: string | null) => void;
  onCreatePosition?: (ouRefId: string, legalEntityRefId: string | null) => void;
  onDelete?: (detail: OrganizationUnitDetailResponse) => void;
  onAssignManager?: (ouRefId: string, managerRefId: string | null) => void;
}

export interface OuInspectViewProps {
  detail: OrganizationUnitDetailResponse;
  leadershipChain?: OrganizationUnitLeadershipChainResponse;
  isLeadershipLoading?: boolean;
  /** Optional lookup maps for resolving friendly "CODE · Name" labels. */
  costCenterMap?: ReadonlyMap<string, CostCenterSummaryResponse>;
  legalEntityMap?: ReadonlyMap<string, LegalEntitySummaryResponse>;
  /** Positions belonging to this OU (if provided, renders the Contained Positions section). */
  containedPositions?: readonly PositionSummaryResponse[];
  /** Optional cached position details to show dotted-line indicator on contained positions. */
  positionDetailsMap?: ReadonlyMap<string, PositionDetailResponse>;
  /** Non-pool positions (headcount === 1) for the Assign Manager dropdown. */
  nonPoolManagerOptions?: readonly PositionSummaryResponse[];
  /** Navigation callbacks (optional: renders clickable links when provided, plain text otherwise). */
  onInspectOu?: (refId: string) => void;
  onInspectPosition?: (refId: string) => void;
  /** Contextual mutation/action callbacks; only buttons with a provided callback are rendered. */
  actions?: OuInspectActions;
}

/** Pure presentational view for inspecting an Organization Unit record. */
export function OuInspectView({
  detail,
  leadershipChain,
  isLeadershipLoading = false,
  costCenterMap,
  legalEntityMap,
  containedPositions,
  positionDetailsMap,
  nonPoolManagerOptions,
  onInspectOu,
  onInspectPosition,
  actions,
}: OuInspectViewProps) {
  const hasTopActions = Boolean(
    actions?.onFocusInChart ||
      actions?.onEdit ||
      actions?.onMove ||
      actions?.onToggleActive ||
      actions?.onCreateChildOu ||
      actions?.onCreatePosition ||
      actions?.onDelete,
  );

  const legalEntityLabel = detail.legalEntityRefId
    ? (() => {
        const le = legalEntityMap?.get(detail.legalEntityRefId);
        return le ? `${le.code} · ${le.legalName}` : detail.legalEntityRefId;
      })()
    : 'Inherited / None';

  const costCenterLabel = detail.costCenterRefId
    ? (() => {
        const cc = costCenterMap?.get(detail.costCenterRefId);
        return cc ? `${cc.code} · ${cc.name}` : detail.costCenterRefId;
      })()
    : '—';

  const chainNodes = leadershipChain?.chain ?? [];

  return (
    <div className="space-y-5">
      {hasTopActions ? (
        <InspectActionBar>
          {actions?.onFocusInChart ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => actions.onFocusInChart!(detail.refId)}
            >
              <Crosshair className="size-3.5" />
              Focus in Chart
            </Button>
          ) : null}

          <Can I="update" a="OrganizationUnit">
            {actions?.onEdit ? (
              <Button size="sm" variant="outline" onClick={() => actions.onEdit!(detail)}>
                <Pencil className="size-3.5" />
                Edit
              </Button>
            ) : null}
            {actions?.onMove ? (
              <Button size="sm" variant="outline" onClick={() => actions.onMove!(detail)}>
                <Move className="size-3.5" />
                Move Parent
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

          {actions?.onCreateChildOu ? (
            <Can I="create" a="OrganizationUnit">
              <Button
                size="sm"
                variant="outline"
                onClick={() => actions.onCreateChildOu!(detail.refId, detail.legalEntityRefId)}
              >
                <FolderPlus className="size-3.5" />
                + Child OU
              </Button>
            </Can>
          ) : null}

          {actions?.onCreatePosition ? (
            <Can I="create" a="Position">
              <Button
                size="sm"
                variant="outline"
                onClick={() => actions.onCreatePosition!(detail.refId, detail.legalEntityRefId)}
              >
                <UserPlus className="size-3.5" />
                + Position
              </Button>
            </Can>
          ) : null}

          {actions?.onDelete ? (
            <Can I="delete" a="OrganizationUnit">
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

      <InspectInfoCard>
        <InfoRow
          label="Status"
          value={<StatusPill status={detail.isActive ? 'Active' : 'Inactive'} />}
        />
        <InfoRow
          label="Unit Type"
          value={`${detail.type.code} · ${detail.type.name} (L${String(detail.type.level)})`}
        />
        <InfoRow
          label="Parent OU"
          value={
            detail.parentRefId ? (
              <InspectEntityLink
                label={`${detail.parentCode ?? ''} · ${detail.parentName ?? ''}`}
                onClick={onInspectOu ? () => onInspectOu(detail.parentRefId!) : undefined}
              />
            ) : (
              'Root Unit'
            )
          }
        />
        <InfoRow
          label="Legal Entity"
          value={<span className={SAFE_BREAK_CLASS}>{legalEntityLabel}</span>}
        />
        <InfoRow
          label="Default Cost Center"
          value={<span className={SAFE_BREAK_CLASS}>{costCenterLabel}</span>}
        />
        <InfoRow
          label="Manager Position"
          value={
            detail.managerRefId ? (
              <InspectEntityLink
                label={`${detail.managerCode ?? ''} · ${detail.managerTitle ?? ''}`}
                onClick={
                  onInspectPosition ? () => onInspectPosition(detail.managerRefId!) : undefined
                }
              />
            ) : (
              'Vacant'
            )
          }
        />
        <InfoRow label="Hierarchy Depth" value={String(detail.depth)} />
        {detail.description ? (
          <InfoRow
            label="Description"
            value={<span className={SAFE_BREAK_CLASS}>{detail.description}</span>}
          />
        ) : null}
      </InspectInfoCard>

      {actions?.onAssignManager ? (
        <Can I="update" a="OrganizationUnit">
          <div className="space-y-2 rounded-xl border border-border/75 p-3">
            <p className="text-xs font-semibold text-foreground">
              Assign Manager Position (Non-Pool Only)
            </p>
            <Select
              value={detail.managerRefId ?? ''}
              onChange={(e) =>
                actions.onAssignManager!(detail.refId, emptyToNull(e.target.value))
              }
            >
              <option value="">Vacant (No Manager)</option>
              {(nonPoolManagerOptions ?? []).map((pos) => (
                <option key={pos.refId} value={pos.refId}>
                  {pos.code} · {pos.title}
                </option>
              ))}
            </Select>
          </div>
        </Can>
      ) : null}

      {containedPositions !== undefined ? (
        <InspectSection title="Contained Positions" count={containedPositions.length}>
          {containedPositions.length === 0 ? (
            <InspectEmptyBox message="No positions belong to this organization unit yet." />
          ) : (
            <div className="space-y-1.5">
              {containedPositions.map((pos) => {
                const posDetailCached = positionDetailsMap?.get(pos.refId);
                const content = (
                  <>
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
                    {onInspectPosition ? (
                      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
                    ) : null}
                  </>
                );

                return onInspectPosition ? (
                  <button
                    key={pos.refId}
                    type="button"
                    onClick={() => onInspectPosition(pos.refId)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/75 bg-card px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-muted/35"
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    key={pos.refId}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/75 bg-card px-3 py-2 text-left"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          )}
        </InspectSection>
      ) : null}

      {isLeadershipLoading ? (
        <InspectSection title="Leadership Chain">
          <div className="space-y-1.5">
            <Skeleton className="h-9 w-full rounded-lg" />
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        </InspectSection>
      ) : chainNodes.length > 0 ? (
        <InspectSection title="Leadership Chain">
          <div className="space-y-1.5">
            {chainNodes.map((node) => {
              const isInteractive = Boolean(onInspectOu) && node.ouRefId !== detail.refId;
              const rowContent = (
                <>
                  <span className={cn('font-medium text-foreground', SAFE_BREAK_CLASS)}>
                    {node.ouCode} · {node.ouName}
                  </span>
                  <span className="max-w-[40%] shrink-0 truncate text-muted-foreground">
                    {node.managerTitle ?? 'Vacant'}
                  </span>
                </>
              );

              return isInteractive ? (
                <button
                  key={node.ouRefId}
                  type="button"
                  onClick={() => onInspectOu!(node.ouRefId)}
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left text-xs transition-colors hover:bg-muted/35"
                >
                  {rowContent}
                </button>
              ) : (
                <div
                  key={node.ouRefId}
                  className="flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 text-left text-xs"
                >
                  {rowContent}
                </div>
              );
            })}
          </div>
        </InspectSection>
      ) : null}
    </div>
  );
}

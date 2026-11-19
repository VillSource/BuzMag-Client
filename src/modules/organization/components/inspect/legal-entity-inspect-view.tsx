import { Can } from '@casl/react';
import { Landmark, Plus, Power, Trash2, XCircle } from 'lucide-react';
import type { LegalEntityDetailResponse } from '@/core/api/generated/types/LegalEntityDetailResponse';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { InfoRow, StatusPill } from '@/core/components/ui/page-kit';
import {
  InspectActionBar,
  InspectInfoCard,
  InspectSection,
} from '@/modules/organization/components/inspect/org-inspect-primitives';
import { SAFE_BREAK_CLASS } from '@/modules/organization/components/org-chart/org-chart-text';

export interface LegalEntityInspectViewProps {
  detail: LegalEntityDetailResponse;
  onCreateCostCenter?: (refId: string) => void;
  onOpenProfile?: () => void;
  onOpenAddBranch?: () => void;
  onActivateBranch?: (legalEntityRefId: string, branchRefId: string) => void;
  onCloseBranch?: (legalEntityRefId: string, branchRefId: string) => void;
  onRemoveBranch?: (legalEntityRefId: string, branchRefId: string) => void;
  isBranchActionPending?: boolean;
}

/** Pure presentational view for inspecting a Legal Entity record and its tax branches. */
export function LegalEntityInspectView({
  detail,
  onCreateCostCenter,
  onOpenProfile,
  onOpenAddBranch,
  onActivateBranch,
  onCloseBranch,
  onRemoveBranch,
  isBranchActionPending = false,
}: LegalEntityInspectViewProps) {
  const hasTopActions = Boolean(onCreateCostCenter || onOpenProfile);

  return (
    <div className="space-y-6">
      {hasTopActions ? (
        <InspectActionBar>
          {onCreateCostCenter ? (
            <Can I="create" a="CostCenter">
              <Button
                size="sm"
                variant="outline"
                onClick={() => onCreateCostCenter(detail.refId)}
              >
                <Landmark className="size-3.5" />
                Create Cost Center
              </Button>
            </Can>
          ) : null}
          {onOpenProfile ? (
            <Can I="update" a="LegalEntity">
              <Button size="sm" variant="outline" onClick={onOpenProfile}>
                Edit Profile
              </Button>
            </Can>
          ) : null}
        </InspectActionBar>
      ) : null}

      <InspectInfoCard>
        <InfoRow label="Tax ID" value={detail.taxId} />
        <InfoRow label="Reg. Number" value={detail.regNumber ?? '—'} />
        <InfoRow
          label="Country / Currency"
          value={`${detail.countryCode} · ${detail.baseCurrency}`}
        />
        <InfoRow label="Time Zone" value={detail.timeZoneId ?? '—'} />
        <InfoRow
          label="Trade Name"
          value={<span className={SAFE_BREAK_CLASS}>{detail.profile.tradeName ?? '—'}</span>}
        />
        <InfoRow
          label="Email"
          value={<span className={SAFE_BREAK_CLASS}>{detail.profile.email ?? '—'}</span>}
        />
      </InspectInfoCard>

      <InspectSection
        title="Tax Branches"
        count={detail.branches.length}
        className="space-y-3"
        action={
          onOpenAddBranch ? (
            <Can I="update" a="LegalEntity">
              <Button size="sm" variant="outline" onClick={onOpenAddBranch}>
                <Plus className="size-3" />
                Add Branch
              </Button>
            </Can>
          ) : null
        }
      >
        {detail.branches.length === 0 ? (
          <p className="text-xs text-muted-foreground">No tax branches registered.</p>
        ) : (
          <div className="space-y-2">
            {detail.branches.map((branch) => (
              <div
                key={branch.refId}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/70 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold">{branch.branchCode}</span>
                    {branch.isHeadOffice ? <Badge variant="secondary">HQ</Badge> : null}
                    <StatusPill status={branch.isActive ? 'Active' : 'Closed'} />
                  </div>
                  <p className="truncate text-xs font-medium text-foreground">{branch.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {branch.address?.rawAddress || branch.intlName}
                  </p>
                </div>

                <Can I="update" a="LegalEntity">
                  <div className="flex shrink-0 items-center gap-1">
                    {branch.isActive
                      ? onCloseBranch && (
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            title="Close branch"
                            disabled={isBranchActionPending}
                            onClick={() => onCloseBranch(detail.refId, branch.refId)}
                          >
                            <XCircle className="size-3.5" />
                          </Button>
                        )
                      : onActivateBranch && (
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            title="Activate branch"
                            disabled={isBranchActionPending}
                            onClick={() => onActivateBranch(detail.refId, branch.refId)}
                          >
                            <Power className="size-3.5" />
                          </Button>
                        )}
                    {!branch.isHeadOffice && onRemoveBranch ? (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-destructive"
                        title="Remove branch"
                        disabled={isBranchActionPending}
                        onClick={() => onRemoveBranch(detail.refId, branch.refId)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </Can>
              </div>
            ))}
          </div>
        )}
      </InspectSection>
    </div>
  );
}

import { useMemo, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Network } from 'lucide-react';
import { getOrganizationUnitQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnit';
import { getOrganizationUnitLeadershipChainQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnitLeadershipChain';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { LegalEntitySummaryResponse } from '@/core/api/generated/types/LegalEntitySummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { OrgInspectSheet } from '@/modules/organization/components/inspect/org-inspect-sheet';
import {
  OuInspectView,
  type OuInspectActions,
} from '@/modules/organization/components/inspect/ou-inspect-view';
import {
  scopedQueryOptions,
  type OrgTenantScope,
} from '@/modules/organization/hooks/use-org-query';

export interface OuInspectSheetProps {
  scope: OrgTenantScope;
  /** Empty string or undefined keeps the sheet closed. */
  inspectRefId: string;
  onClose: () => void;
  onCopyDeepLink: () => void;
  footerActions?: ReactNode;
  costCenterMap?: ReadonlyMap<string, CostCenterSummaryResponse>;
  legalEntityMap?: ReadonlyMap<string, LegalEntitySummaryResponse>;
  /** All positions or pre-filtered positions; this sheet filters by `pos.orgUnitRefId === inspectRefId`. */
  allPositions?: readonly PositionSummaryResponse[];
  positionDetailsMap?: ReadonlyMap<string, PositionDetailResponse>;
  nonPoolManagerOptions?: readonly PositionSummaryResponse[];
  onInspectOu?: (refId: string) => void;
  onInspectPosition?: (refId: string) => void;
  actions?: OuInspectActions;
}

/** Smart container for inspecting an Organization Unit in a right-hand drawer. */
export function OuInspectSheet({
  scope,
  inspectRefId,
  onClose,
  onCopyDeepLink,
  footerActions,
  costCenterMap,
  legalEntityMap,
  allPositions,
  positionDetailsMap,
  nonPoolManagerOptions,
  onInspectOu,
  onInspectPosition,
  actions,
}: OuInspectSheetProps) {
  const isOpen = Boolean(inspectRefId);

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getOrganizationUnitQueryOptions({ path: { refId: inspectRefId } })),
    enabled: isOpen,
  });

  const leadershipQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitLeadershipChainQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: isOpen,
  });

  const containedPositions = useMemo(
    () => (allPositions ? allPositions.filter((pos) => pos.orgUnitRefId === inspectRefId) : undefined),
    [allPositions, inspectRefId],
  );

  const detail = detailQuery.data;

  return (
    <OrgInspectSheet
      open={isOpen}
      onClose={onClose}
      icon={<Network className="mt-0.5 size-4 shrink-0 text-primary" />}
      title={detail?.name ?? 'Organization Unit'}
      subtitle={detail ? `${detail.code} · ${detail.intlName}` : 'Loading organization unit…'}
      isLoading={detailQuery.isLoading}
      isError={detailQuery.isError}
      errorMessage="Unable to load organization unit details."
      onRetry={() => void detailQuery.refetch()}
      hasData={Boolean(detail)}
      onCopyDeepLink={onCopyDeepLink}
      footerActions={footerActions}
    >
      {detail ? (
        <OuInspectView
          detail={detail}
          leadershipChain={leadershipQuery.data}
          isLeadershipLoading={leadershipQuery.isLoading}
          costCenterMap={costCenterMap}
          legalEntityMap={legalEntityMap}
          containedPositions={containedPositions}
          positionDetailsMap={positionDetailsMap}
          nonPoolManagerOptions={nonPoolManagerOptions}
          onInspectOu={onInspectOu}
          onInspectPosition={onInspectPosition}
          actions={actions}
        />
      ) : null}
    </OrgInspectSheet>
  );
}

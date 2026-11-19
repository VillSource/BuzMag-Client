import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserCheck } from 'lucide-react';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionReportingChainQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionReportingChain';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import { OrgInspectSheet } from '@/modules/organization/components/inspect/org-inspect-sheet';
import {
  PositionInspectView,
  type PositionInspectActions,
} from '@/modules/organization/components/inspect/position-inspect-view';
import {
  scopedQueryOptions,
  type OrgTenantScope,
} from '@/modules/organization/hooks/use-org-query';

export interface PositionInspectSheetProps {
  scope: OrgTenantScope;
  /** Empty string or undefined keeps the sheet closed. */
  inspectRefId: string;
  onClose: () => void;
  onCopyDeepLink: () => void;
  footerActions?: ReactNode;
  ouSummaryMap?: ReadonlyMap<string, OrganizationUnitSummaryResponse>;
  ouNameMap?: ReadonlyMap<string, string>;
  vacancyMap?: ReadonlyMap<string, PositionVacancyResponse>;
  onInspectOu?: (refId: string) => void;
  onInspectPosition?: (refId: string) => void;
  actions?: PositionInspectActions;
  showJsonPayload?: boolean;
}

/** Smart container for inspecting a Position in a right-hand drawer. */
export function PositionInspectSheet({
  scope,
  inspectRefId,
  onClose,
  onCopyDeepLink,
  footerActions,
  ouSummaryMap,
  ouNameMap,
  vacancyMap,
  onInspectOu,
  onInspectPosition,
  actions,
  showJsonPayload = false,
}: PositionInspectSheetProps) {
  const isOpen = Boolean(inspectRefId);

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: inspectRefId } })),
    enabled: isOpen,
  });

  const reportingChainQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionReportingChainQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: isOpen,
  });

  const detail = detailQuery.data;

  return (
    <OrgInspectSheet
      open={isOpen}
      onClose={onClose}
      icon={<UserCheck className="mt-0.5 size-4 shrink-0 text-primary" />}
      title={detail?.title ?? 'Position'}
      subtitle={detail ? `${detail.code} · ${detail.intlTitle}` : 'Loading position…'}
      isLoading={detailQuery.isLoading}
      isError={detailQuery.isError}
      errorMessage="Unable to load position details."
      onRetry={() => void detailQuery.refetch()}
      hasData={Boolean(detail)}
      onCopyDeepLink={onCopyDeepLink}
      footerActions={footerActions}
    >
      {detail ? (
        <PositionInspectView
          detail={detail}
          ouSummaryMap={ouSummaryMap}
          ouNameMap={ouNameMap}
          vacancy={vacancyMap?.get(detail.refId) ?? null}
          reportingChain={reportingChainQuery.data}
          isChainLoading={reportingChainQuery.isLoading}
          isChainError={reportingChainQuery.isError}
          onRetryChain={() => void reportingChainQuery.refetch()}
          onInspectOu={onInspectOu}
          onInspectPosition={onInspectPosition}
          actions={actions}
          showJsonPayload={showJsonPayload}
        />
      ) : null}
    </OrgInspectSheet>
  );
}

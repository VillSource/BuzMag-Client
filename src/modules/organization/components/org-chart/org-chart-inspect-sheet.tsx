import { ExternalLink } from 'lucide-react';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import { Button } from '@/core/components/ui/button';
import {
  OuInspectSheet,
  PositionInspectSheet,
} from '@/modules/organization/components/inspect';
import type { OrgTenantScope } from '@/modules/organization/hooks/use-org-query';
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

/** Thin dual-mode dispatcher delegating Org Chart inspection to shared OU / Position sheets. */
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
  const ouInspectId = inspectKind === 'ou' ? inspectId : '';
  const positionInspectId = inspectKind === 'position' ? inspectId : '';

  return (
    <>
      <OuInspectSheet
        scope={scope}
        inspectRefId={ouInspectId}
        onClose={onClose}
        onCopyDeepLink={onCopyDeepLink}
        costCenterMap={costCenterMap}
        allPositions={allPositions}
        positionDetailsMap={positionDetailsMap}
        nonPoolManagerOptions={nonPoolManagerOptions}
        onInspectOu={onInspectOu}
        onInspectPosition={onInspectPosition}
        footerActions={
          ouInspectId ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenInDirectory('ou', ouInspectId)}
            >
              <ExternalLink className="size-3.5" />
              <span>OU Directory</span>
            </Button>
          ) : null
        }
        actions={{
          onFocusInChart: onFocusOu,
          onEdit: (detail) => onEditOu(detail.refId),
          onMove: (detail) => onMoveOu(detail.refId),
          onToggleActive: onToggleOuActive,
          onCreateChildOu,
          onCreatePosition: onCreatePositionInOu,
          onAssignManager: onAssignOuManager,
          onDelete: (detail) =>
            onRequestDelete({
              kind: 'ou',
              refId: detail.refId,
              code: detail.code,
              name: detail.name,
            }),
        }}
      />

      <PositionInspectSheet
        scope={scope}
        inspectRefId={positionInspectId}
        onClose={onClose}
        onCopyDeepLink={onCopyDeepLink}
        ouSummaryMap={ouSummaryMap}
        vacancyMap={vacancyMap}
        onInspectOu={onInspectOu}
        onInspectPosition={onInspectPosition}
        footerActions={
          positionInspectId ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenInDirectory('position', positionInspectId)}
            >
              <ExternalLink className="size-3.5" />
              <span>Positions Directory</span>
            </Button>
          ) : null
        }
        actions={{
          onEdit: (detail) => onEditPosition(detail.refId),
          onMoveReporting: (detail) => onMovePositionReporting(detail.refId),
          onToggleActive: onTogglePositionActive,
          onCreateDirectReport,
          onUnlinkDottedLine,
          onDelete: (detail) =>
            onRequestDelete({
              kind: 'position',
              refId: detail.refId,
              code: detail.code,
              name: detail.title,
            }),
        }}
      />
    </>
  );
}

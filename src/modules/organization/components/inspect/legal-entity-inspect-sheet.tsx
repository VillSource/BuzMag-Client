import type { ReactNode } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { activateTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useActivateTaxBranch';
import { closeTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useCloseTaxBranch';
import { getLegalEntityQueryOptions } from '@/core/api/generated/hooks/legalEntities/useGetLegalEntity';
import { removeTaxBranchMutationOptions } from '@/core/api/generated/hooks/legalEntities/useRemoveTaxBranch';
import { LegalEntityInspectView } from '@/modules/organization/components/inspect/legal-entity-inspect-view';
import { OrgInspectSheet } from '@/modules/organization/components/inspect/org-inspect-sheet';
import { useOrgMutationHandlers } from '@/modules/organization/hooks/use-org-mutation-handlers';
import {
  scopedQueryOptions,
  type OrgTenantScope,
} from '@/modules/organization/hooks/use-org-query';

const API_PREFIX = '/api/v1/organizations/legal-entities';

const branchMessages = {
  activateBranch: { success: 'Branch activated', failure: 'Failed to activate branch' },
  closeBranch: { success: 'Branch closed', failure: 'Failed to close branch' },
  removeBranch: { success: 'Branch removed', failure: 'Failed to remove branch' },
};

export interface LegalEntityInspectSheetProps {
  scope: OrgTenantScope;
  /** Empty string or undefined keeps the sheet closed. */
  inspectRefId: string;
  onClose: () => void;
  onCopyDeepLink: () => void;
  footerActions?: ReactNode;
  onCreateCostCenter?: (refId: string) => void;
  onOpenProfile?: () => void;
  onOpenAddBranch?: () => void;
}

/** Smart container for inspecting a Legal Entity and managing its tax branches. */
export function LegalEntityInspectSheet({
  scope,
  inspectRefId,
  onClose,
  onCopyDeepLink,
  footerActions,
  onCreateCostCenter,
  onOpenProfile,
  onOpenAddBranch,
}: LegalEntityInspectSheetProps) {
  const isOpen = Boolean(inspectRefId);
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const detailQuery = useQuery({
    ...scopedQueryOptions(scope, getLegalEntityQueryOptions({ path: { refId: inspectRefId } })),
    enabled: isOpen,
  });

  const activateBranchMutation = useMutation({
    ...activateTaxBranchMutationOptions(),
    ...mutationHandlers(branchMessages.activateBranch),
  });
  const closeBranchMutation = useMutation({
    ...closeTaxBranchMutationOptions(),
    ...mutationHandlers(branchMessages.closeBranch),
  });
  const removeBranchMutation = useMutation({
    ...removeTaxBranchMutationOptions(),
    ...mutationHandlers(branchMessages.removeBranch),
  });

  const isBranchActionPending =
    activateBranchMutation.isPending ||
    closeBranchMutation.isPending ||
    removeBranchMutation.isPending;

  const detail = detailQuery.data;

  return (
    <OrgInspectSheet
      open={isOpen}
      onClose={onClose}
      icon={<Building2 className="mt-0.5 size-4 shrink-0 text-primary" />}
      title={detail?.legalName ?? 'Legal Entity'}
      subtitle={detail ? `${detail.code} · ${detail.intlName}` : 'Loading details…'}
      isLoading={detailQuery.isLoading}
      isError={detailQuery.isError}
      errorMessage="Unable to load legal entity details."
      onRetry={() => void detailQuery.refetch()}
      hasData={Boolean(detail)}
      onCopyDeepLink={onCopyDeepLink}
      footerActions={footerActions}
    >
      {detail ? (
        <LegalEntityInspectView
          detail={detail}
          onCreateCostCenter={onCreateCostCenter}
          onOpenProfile={onOpenProfile}
          onOpenAddBranch={onOpenAddBranch}
          isBranchActionPending={isBranchActionPending}
          onActivateBranch={(legalEntityRefId, refId) =>
            activateBranchMutation.mutate({ path: { legalEntityRefId, refId } })
          }
          onCloseBranch={(legalEntityRefId, refId) =>
            closeBranchMutation.mutate({ path: { legalEntityRefId, refId } })
          }
          onRemoveBranch={(legalEntityRefId, refId) =>
            removeBranchMutation.mutate({ path: { legalEntityRefId, refId } })
          }
        />
      ) : null}
    </OrgInspectSheet>
  );
}

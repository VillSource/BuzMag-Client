import { useCallback, useMemo } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { getJobGradeLookupsQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGradeLookups';
import { getJobLookupsQueryOptions } from '@/core/api/generated/hooks/jobs/useGetJobLookups';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { activateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useActivateOrganizationUnit';
import { assignOrganizationUnitManagerPositionMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useAssignOrganizationUnitManagerPosition';
import { createOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useCreateOrganizationUnit';
import { deactivateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useDeactivateOrganizationUnit';
import { deleteOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useDeleteOrganizationUnit';
import { getOrganizationTreeQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationTree';
import { moveOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useMoveOrganizationUnit';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { updateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useUpdateOrganizationUnit';
import { getOrganizationUnitTypeLookupsQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useGetOrganizationUnitTypeLookups';
import { activatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useActivatePosition';
import { createPositionMutationOptions } from '@/core/api/generated/hooks/positions/useCreatePosition';
import { deactivatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeactivatePosition';
import { deletePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeletePosition';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionVacancyStatusQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionVacancyStatus';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import { updatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useUpdatePosition';
import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { OrganizationTreeNodeResponse } from '@/core/api/generated/types/OrganizationTreeNodeResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import { updatePositionBodySchema } from '@/core/api/generated/zod/positions/updatePositionSchema';
import { validateWithZod } from '@/modules/organization/components/org-form-helpers';
import {
  orgCrudMessages,
  useOrgMutationHandlers,
} from '@/modules/organization/hooks/use-org-mutation-handlers';
import {
  type OrgTenantScope,
  scopedQueryOptions,
  useOrgInvalidate,
} from '@/modules/organization/hooks/use-org-query';

const ORG_API_PREFIX = '/api/v1/organizations';

const EMPTY_OUS: OrganizationUnitSummaryResponse[] = [];
const EMPTY_TREE: OrganizationTreeNodeResponse[] = [];
const EMPTY_POSITIONS: PositionSummaryResponse[] = [];

function toFallbackTreeNode(
  ou: OrganizationUnitSummaryResponse,
  children: OrganizationTreeNodeResponse[],
): OrganizationTreeNodeResponse {
  return {
    refId: ou.refId,
    code: ou.code,
    name: ou.name,
    intlName: ou.intlName,
    typeRefId: ou.typeRefId,
    typeCode: ou.typeCode,
    typeName: ou.typeName,
    typeLevel: ou.typeLevel,
    depth: ou.depth,
    hierarchyPath: ou.hierarchyPath,
    isActive: ou.isActive,
    costCenterRefId: null,
    managerRefId: ou.managerRefId,
    managerCode: ou.managerCode,
    managerTitle: ou.managerTitle,
    children,
  };
}

function collectTreeRefIds(
  nodes: readonly OrganizationTreeNodeResponse[],
  target: Set<string>,
): void {
  for (const node of nodes) {
    target.add(node.refId);
    if (node.children.length > 0) {
      collectTreeRefIds(node.children, target);
    }
  }
}

function buildFallbackOuRoots(
  allOus: readonly OrganizationUnitSummaryResponse[],
  existingRefIds: ReadonlySet<string>,
  activeOnly: boolean,
): OrganizationTreeNodeResponse[] {
  const missing = allOus.filter(
    (ou) => !existingRefIds.has(ou.refId) && (!activeOnly || ou.isActive),
  );
  if (missing.length === 0) return EMPTY_TREE;

  const missingIds = new Set(missing.map((ou) => ou.refId));
  const childrenByParent = new Map<string, OrganizationUnitSummaryResponse[]>();
  const roots: OrganizationUnitSummaryResponse[] = [];

  for (const ou of missing) {
    if (ou.parentRefId && missingIds.has(ou.parentRefId) && ou.parentRefId !== ou.refId) {
      const list = childrenByParent.get(ou.parentRefId) ?? [];
      list.push(ou);
      childrenByParent.set(ou.parentRefId, list);
    } else {
      roots.push(ou);
    }
  }

  const visited = new Set<string>();
  const buildNode = (ou: OrganizationUnitSummaryResponse): OrganizationTreeNodeResponse | null => {
    if (visited.has(ou.refId)) return null;
    visited.add(ou.refId);
    const childNodes = (childrenByParent.get(ou.refId) ?? [])
      .map(buildNode)
      .filter((child): child is OrganizationTreeNodeResponse => child !== null);
    return toFallbackTreeNode(ou, childNodes);
  };

  return roots
    .map(buildNode)
    .filter((node): node is OrganizationTreeNodeResponse => node !== null);
}

const ouMessages = {
  ...orgCrudMessages('Organization unit'),
  move: { success: 'Organization unit parent updated', failure: 'Failed to move organization unit' },
  assignManager: { success: 'Manager position updated', failure: 'Failed to assign manager' },
};

const posMessages = {
  ...orgCrudMessages('Position'),
  moveReporting: { success: 'Reporting line updated', failure: 'Failed to update reporting line' },
};

export interface MovePositionReportingInput {
  positionRefId: string;
  orgUnitRefId?: string;
  reportsToRefId?: string | null;
  dottedLineRefId?: string | null;
}

interface UseOrgChartDataOptions {
  scope: OrgTenantScope;
  legalEntitySearchRefId: string;
  showInactive: boolean;
  loadOuLookups: boolean;
  loadPositionLookups: boolean;
  loadNonPoolManagers: boolean;
}

export function useOrgChartData({
  scope,
  legalEntitySearchRefId,
  showInactive,
  loadOuLookups,
  loadPositionLookups,
  loadNonPoolManagers,
}: UseOrgChartDataOptions) {
  const queryClient = useQueryClient();
  const invalidateOrg = useOrgInvalidate();
  const ouHandlers = useOrgMutationHandlers(ORG_API_PREFIX);
  const posHandlers = useOrgMutationHandlers(ORG_API_PREFIX);

  const legalEntitiesQuery = useQuery(
    scopedQueryOptions(scope, searchLegalEntitiesQueryOptions({ query: { PageSize: 100 } })),
  );

  const legalEntities = legalEntitiesQuery.data?.items ?? [];
  const activeLegalEntityId = useMemo(() => {
    if (legalEntitySearchRefId) {
      const exists = legalEntities.some((le) => le.refId === legalEntitySearchRefId);
      if (exists || legalEntitiesQuery.isLoading) return legalEntitySearchRefId;
    }
    return '';
  }, [legalEntitySearchRefId, legalEntities, legalEntitiesQuery.isLoading]);

  const targetLegalEntityIds = useMemo(
    () => (activeLegalEntityId ? [activeLegalEntityId] : legalEntities.map((le) => le.refId)),
    [activeLegalEntityId, legalEntities],
  );

  const treeQueries = useQueries({
    queries: targetLegalEntityIds.map((leId) =>
      scopedQueryOptions(
        scope,
        getOrganizationTreeQueryOptions({
          query: {
            LegalEntityRefId: leId,
            ActiveOnly: !showInactive,
          },
        }),
      ),
    ),
  });

  const allOusQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: { PageSize: 100, RootOnly: false, VacantManagerOnly: false },
      }),
    ),
  );

  const allOus = allOusQuery.data?.items ?? EMPTY_OUS;

  const treeSignature = treeQueries.map((q) => `${q.dataUpdatedAt}`).join('|');

  const treeRoots = useMemo(() => {
    const merged: OrganizationTreeNodeResponse[] = [];
    const seen = new Set<string>();
    for (const q of treeQueries) {
      for (const root of q.data ?? []) {
        if (seen.has(root.refId)) continue;
        merged.push(root);
        collectTreeRefIds([root], seen);
      }
    }
    if (!activeLegalEntityId) {
      const fallbackRoots = buildFallbackOuRoots(allOus, seen, !showInactive);
      for (const root of fallbackRoots) {
        merged.push(root);
      }
    }
    return merged;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [treeSignature, activeLegalEntityId, allOus, showInactive]);

  const isTreeLoading =
    (!activeLegalEntityId && (legalEntitiesQuery.isLoading || allOusQuery.isLoading)) ||
    treeQueries.some((q) => q.isLoading);
  const isTreeFetching =
    (!activeLegalEntityId && (legalEntitiesQuery.isFetching || allOusQuery.isFetching)) ||
    treeQueries.some((q) => q.isFetching);
  const isTreeError = treeQueries.some((q) => q.isError);

  const treeQuery = useMemo(
    () => ({
      data: treeRoots,
      isLoading: isTreeLoading,
      isFetching: isTreeFetching,
      isError: isTreeError,
    }),
    [treeRoots, isTreeLoading, isTreeFetching, isTreeError],
  );

  const positionsQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: activeLegalEntityId || undefined,
        },
      }),
    ),
  );

  const positions = positionsQuery.data?.items ?? EMPTY_POSITIONS;

  // Hydrate full position details to retrieve dottedLine relationships (absent from PositionSummaryResponse)
  const positionDetailQueries = useQueries({
    queries: positions.map((pos) => ({
      ...scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: pos.refId } })),
      staleTime: 60_000,
    })),
  });

  const detailSignature = positionDetailQueries
    .map((q) => `${q.data?.refId ?? ''}:${q.dataUpdatedAt}`)
    .join('|');

  const positionDetailsMap = useMemo(() => {
    const map = new Map<string, PositionDetailResponse>();
    for (const q of positionDetailQueries) {
      if (q.data) {
        map.set(q.data.refId, q.data);
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailSignature]);

  const isHydratingDottedLines = positionDetailQueries.some((q) => q.isLoading);

  const vacancyQueries = useQueries({
    queries: targetLegalEntityIds.map((leId) =>
      scopedQueryOptions(
        scope,
        getPositionVacancyStatusQueryOptions({
          query: {
            LegalEntityRefId: leId,
            ActiveOnly: !showInactive,
          },
        }),
      ),
    ),
  });

  const vacancySignature = vacancyQueries.map((q) => `${q.dataUpdatedAt}`).join('|');

  const vacancyMap = useMemo(() => {
    const map = new Map<string, PositionVacancyResponse>();
    for (const q of vacancyQueries) {
      for (const item of q.data ?? []) {
        map.set(item.positionRefId, item);
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vacancySignature]);

  const costCentersQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: activeLegalEntityId || undefined,
          IsActive: true,
        },
      }),
    ),
  );

  const costCenterMap = useMemo(() => {
    const map = new Map<string, CostCenterSummaryResponse>();
    for (const cc of costCentersQuery.data?.items ?? []) {
      map.set(cc.refId, cc);
    }
    return map;
  }, [costCentersQuery.data?.items]);

  const allActivePositionsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: { PageSize: 100, IsActive: true },
      }),
    ),
    enabled: loadNonPoolManagers,
  });

  const nonPoolManagerOptions = useMemo(
    () =>
      (allActivePositionsQuery.data?.items ?? []).filter(
        (pos) => Number(pos.headcount) === 1,
      ),
    [allActivePositionsQuery.data?.items],
  );

  const unitTypesQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitTypeLookupsQueryOptions({ query: { activeOnly: false } }),
    ),
    enabled: loadOuLookups,
  });

  const jobsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobLookupsQueryOptions({ query: { ActiveOnly: false } }),
    ),
    enabled: loadPositionLookups,
  });

  const gradesQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getJobGradeLookupsQueryOptions({ query: { activeOnly: false } }),
    ),
    enabled: loadPositionLookups,
  });

  const ouSummaryMap = useMemo(() => {
    const map = new Map<string, OrganizationUnitSummaryResponse>();
    for (const ou of allOus) {
      map.set(ou.refId, ou);
    }
    return map;
  }, [allOus]);

  const legalEntityOus = useMemo(
    () =>
      allOus.filter(
        (ou) => !activeLegalEntityId || ou.legalEntityRefId === activeLegalEntityId,
      ),
    [allOus, activeLegalEntityId],
  );

  // Mutations
  const createOuMutation = useMutation({
    ...createOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.create),
  });
  const updateOuMutation = useMutation({
    ...updateOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.update),
  });
  const moveOuMutation = useMutation({
    ...moveOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.move),
  });
  const assignOuManagerMutation = useMutation({
    ...assignOrganizationUnitManagerPositionMutationOptions(),
    ...ouHandlers(ouMessages.assignManager),
  });
  const activateOuMutation = useMutation({
    ...activateOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.activate),
  });
  const deactivateOuMutation = useMutation({
    ...deactivateOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.deactivate),
  });
  const deleteOuMutation = useMutation({
    ...deleteOrganizationUnitMutationOptions(),
    ...ouHandlers(ouMessages.remove),
  });

  const createPositionMutation = useMutation({
    ...createPositionMutationOptions(),
    ...posHandlers(posMessages.create),
  });
  const updatePositionMutation = useMutation({
    ...updatePositionMutationOptions(),
    ...posHandlers(posMessages.update),
  });
  const moveReportingMutation = useMutation({
    ...updatePositionMutationOptions(),
    ...posHandlers(posMessages.moveReporting),
  });
  const activatePositionMutation = useMutation({
    ...activatePositionMutationOptions(),
    ...posHandlers(posMessages.activate),
  });
  const deactivatePositionMutation = useMutation({
    ...deactivatePositionMutationOptions(),
    ...posHandlers(posMessages.deactivate),
  });
  const deletePositionMutation = useMutation({
    ...deletePositionMutationOptions(),
    ...posHandlers(posMessages.remove),
  });

  /**
   * Updates a position's reporting lines (and/or OU) without clobbering fields omitted
   * from PositionSummaryResponse (e.g. description, approvalLimit, costCenter, dates).
   */
  const movePositionReportingLine = useCallback(
    async ({
      positionRefId,
      orgUnitRefId,
      reportsToRefId,
      dottedLineRefId,
    }: MovePositionReportingInput): Promise<boolean> => {
      try {
        const detail = await queryClient.ensureQueryData(
          scopedQueryOptions(scope, getPositionQueryOptions({ path: { refId: positionRefId } })),
        );

        const nextOrgUnitRefId =
          orgUnitRefId !== undefined ? orgUnitRefId : (detail.orgUnitRefId ?? '');
        const nextReportsToRefId =
          reportsToRefId !== undefined
            ? reportsToRefId
            : (detail.reportsTo?.refId ?? null);
        const nextDottedLineRefId =
          dottedLineRefId !== undefined
            ? dottedLineRefId
            : (detail.dottedLine?.refId ?? null);

        const payload = {
          orgUnitRefId: nextOrgUnitRefId,
          jobRefId: detail.job.refId,
          jobGradeRefId: detail.jobGrade.refId,
          code: detail.code,
          title: detail.title,
          intlTitle: detail.intlTitle,
          description: detail.description ?? null,
          costCenterRefId: detail.costCenter?.refId ?? null,
          taxBranchRefId: detail.taxBranchRefId ?? null,
          approvalLimit: detail.approvalLimit ?? null,
          approvalCurrency: detail.approvalCurrency ?? null,
          reportsToRefId: nextReportsToRefId,
          dottedLineRefId: nextDottedLineRefId,
          headcount: Number(detail.headcount) || 1,
          isLeadership: detail.isLeadership,
          validFrom: detail.validFrom ?? null,
          validTo: detail.validTo ?? null,
        };

        const validated = validateWithZod(updatePositionBodySchema, payload, [
          'orgUnitRefId',
          'jobRefId',
          'jobGradeRefId',
          'code',
          'title',
          'intlTitle',
        ]);

        if (!validated.success) {
          const message =
            Object.values(validated.errors)[0] ?? 'Invalid position reporting payload';
          toast.error(message);
          return false;
        }

        await moveReportingMutation.mutateAsync({
          path: { refId: positionRefId },
          body: validated.data,
        });
        return true;
      } catch {
        return false;
      }
    },
    [queryClient, scope, moveReportingMutation],
  );

  const refetchAll = useCallback(() => {
    void invalidateOrg(ORG_API_PREFIX);
  }, [invalidateOrg]);

  return {
    legalEntitiesQuery,
    legalEntities,
    activeLegalEntityId,
    treeQuery,
    treeRoots: treeQuery.data ?? EMPTY_TREE,
    allOusQuery,
    allOus,
    legalEntityOus,
    ouSummaryMap,
    positionsQuery,
    positions,
    positionDetailsMap,
    isHydratingDottedLines,
    vacancyMap,
    costCenters: costCentersQuery.data?.items ?? [],
    costCenterMap,
    nonPoolManagerOptions,
    unitTypes: unitTypesQuery.data ?? [],
    jobs: jobsQuery.data ?? [],
    grades: gradesQuery.data ?? [],
    refetchAll,
    mutations: {
      createOu: createOuMutation,
      updateOu: updateOuMutation,
      moveOu: moveOuMutation,
      assignOuManager: assignOuManagerMutation,
      activateOu: activateOuMutation,
      deactivateOu: deactivateOuMutation,
      deleteOu: deleteOuMutation,
      createPosition: createPositionMutation,
      updatePosition: updatePositionMutation,
      moveReporting: moveReportingMutation,
      movePositionReportingLine,
      activatePosition: activatePositionMutation,
      deactivatePosition: deactivatePositionMutation,
      deletePosition: deletePositionMutation,
    },
  };
}

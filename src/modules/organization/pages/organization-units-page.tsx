import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import {
  ChevronDown,
  ChevronRight,
  GitBranch,
  Move,
  Network,
  Pencil,
  Plus,
  Power,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { activateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useActivateOrganizationUnit';
import { assignOrganizationUnitManagerPositionMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useAssignOrganizationUnitManagerPosition';
import { createOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useCreateOrganizationUnit';
import { deactivateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useDeactivateOrganizationUnit';
import { deleteOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useDeleteOrganizationUnit';
import { getOrganizationTreeQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationTree';
import { getOrganizationUnitQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnit';
import { getOrganizationUnitLeadershipChainQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useGetOrganizationUnitLeadershipChain';
import { moveOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useMoveOrganizationUnit';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { updateOrganizationUnitMutationOptions } from '@/core/api/generated/hooks/organizationUnits/useUpdateOrganizationUnit';
import { getOrganizationUnitTypeLookupsQueryOptions } from '@/core/api/generated/hooks/organizationUnitTypes/useGetOrganizationUnitTypeLookups';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import type { OrganizationTreeNodeResponse } from '@/core/api/generated/types/OrganizationTreeNodeResponse';
import type { OrganizationUnitDetailResponse } from '@/core/api/generated/types/OrganizationUnitDetailResponse';
import type { OrganizationUnitLeadershipChainResponse } from '@/core/api/generated/types/OrganizationUnitLeadershipChainResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { createOrganizationUnitBodySchema } from '@/core/api/generated/zod/organizationUnits/createOrganizationUnitSchema';
import { updateOrganizationUnitBodySchema } from '@/core/api/generated/zod/organizationUnits/updateOrganizationUnitSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { InfoRow, PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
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
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgFormDialog,
  OrgHeaderMeta,
  orgStatusColumn,
  OrgSwitchField,
  OrgTextareaField,
  OrgTextField,
} from '@/modules/organization/components/org-crud-ui';
import {
  clampGridPageSize,
  OrgDataTable,
  type DataGridFilter,
} from '@/modules/organization/components/org-data-table';
import {
  collectDescendantIds,
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgFormDialog } from '@/modules/organization/hooks/use-org-form-dialog';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  orgCrudMessages,
  useOrgMutationHandlers,
} from '@/modules/organization/hooks/use-org-mutation-handlers';
import { scopedQueryOptions } from '@/modules/organization/hooks/use-org-query';

interface OuFormState {
  code: string;
  name: string;
  intlName: string;
  typeRefId: string;
  parentRefId: string;
  legalEntityRefId: string;
  costCenterRefId: string;
  managerRefId: string;
  allowExternalManager: boolean;
  description: string;
}

const INITIAL_FORM: OuFormState = {
  code: '',
  name: '',
  intlName: '',
  typeRefId: '',
  parentRefId: '',
  legalEntityRefId: '',
  costCenterRefId: '',
  managerRefId: '',
  allowExternalManager: false,
  description: '',
};

const EMPTY_OUS: OrganizationUnitSummaryResponse[] = [];
const CASL_SUBJECT = 'OrganizationUnit';
const API_PREFIX = '/api/v1/organizations/organization-units';
const REQUIRED_FIELDS = ['code', 'name', 'intlName', 'typeRefId'] as const;

const messages = {
  ...orgCrudMessages('Organization unit'),
  move: { success: 'Organization unit moved', failure: 'Failed to move' },
  assignManager: { success: 'Manager position updated', failure: 'Failed to assign manager' },
};

function resolveAncestorLegalEntity(
  parentRefId: string | null | undefined,
  allUnits: readonly OrganizationUnitSummaryResponse[],
): string {
  const byRefId = new Map(allUnits.map((u) => [u.refId, u]));
  const visited = new Set<string>();
  let currentId = parentRefId ?? null;

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const node = byRefId.get(currentId);
    if (!node) break;
    if (node.legalEntityRefId) return node.legalEntityRefId;
    currentId = node.parentRefId ?? null;
  }
  return '';
}

function summaryToFormState(item: OrganizationUnitSummaryResponse): OuFormState {
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    typeRefId: item.typeRefId,
    parentRefId: item.parentRefId ?? '',
    legalEntityRefId: item.legalEntityRefId ?? '',
    costCenterRefId: '',
    managerRefId: item.managerRefId ?? '',
    allowExternalManager: false,
    description: '',
  };
}

function detailToFormState(detail: OrganizationUnitDetailResponse): OuFormState {
  return {
    code: detail.code,
    name: detail.name,
    intlName: detail.intlName,
    typeRefId: detail.type.refId,
    parentRefId: detail.parentRefId ?? '',
    legalEntityRefId: detail.legalEntityRefId ?? '',
    costCenterRefId: detail.costCenterRefId ?? '',
    managerRefId: detail.managerRefId ?? '',
    allowExternalManager: false,
    description: detail.description ?? '',
  };
}

export default function OrganizationUnitsPage({
  module,
  menu,
  sectionId,
  search,
}: WorkspacePageProps) {
  const navigate = useNavigate();
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    toGridPagination,
    pageNumber,
    pageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 20 });
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const viewMode: 'list' | 'tree' = search.tab === 'tree' ? 'tree' : 'list';
  const legalEntityFilter = search.legalEntityRefId ?? '';
  const inspectRefId = search.inspectId ?? '';

  const [deleteTarget, setDeleteTarget] = useState<OrganizationUnitSummaryResponse | null>(null);
  const [moveTarget, setMoveTarget] = useState<OrganizationUnitSummaryResponse | null>(null);
  const [moveParentId, setMoveParentId] = useState('');

  const prefillLegalEntity = useCallback(
    (setForm: React.Dispatch<React.SetStateAction<OuFormState>>) => {
      if (!search.legalEntityRefId) return;
      setForm((f) => ({
        ...f,
        legalEntityRefId: search.legalEntityRefId ?? f.legalEntityRefId,
      }));
    },
    [search.legalEntityRefId],
  );

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
    onActionCreate: prefillLegalEntity,
  });
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          RootOnly: false,
          VacantManagerOnly: false,
        },
      }),
    ),
  );

  // Full list for circular-parent validation & parent lookup (max PageSize 100)
  const allOusQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: { PageSize: 100, RootOnly: false, VacantManagerOnly: false },
      }),
    ),
  );

  const unitTypesQuery = useQuery(
    scopedQueryOptions(
      scope,
      getOrganizationUnitTypeLookupsQueryOptions({ query: { activeOnly: false } }),
    ),
  );

  const legalEntitiesQuery = useQuery(
    scopedQueryOptions(scope, searchLegalEntitiesQueryOptions({ query: { PageSize: 100 } })),
  );

  const treeLegalEntityId =
    legalEntityFilter || legalEntitiesQuery.data?.items?.[0]?.refId || '';

  const treeQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationTreeQueryOptions({
        query: { LegalEntityRefId: treeLegalEntityId },
      }),
    ),
    enabled: viewMode === 'tree' && Boolean(treeLegalEntityId),
  });

  const allOus = allOusQuery.data?.items ?? EMPTY_OUS;
  const inheritedLegalEntityRefId = useMemo(
    () => resolveAncestorLegalEntity(form.parentRefId, allOus),
    [form.parentRefId, allOus],
  );
  const parentHasLegalEntity = Boolean(inheritedLegalEntityRefId);
  const effectiveLegalEntityRefId = parentHasLegalEntity
    ? inheritedLegalEntityRefId
    : form.legalEntityRefId;

  // Cost centers filtered strictly to the same legal entity
  const costCentersQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: effectiveLegalEntityRefId || undefined,
          IsActive: true,
        },
      }),
    ),
    enabled: Boolean(effectiveLegalEntityRefId),
  });

  // All positions so we can filter out pool positions (headcount > 1)
  const positionsQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: { PageSize: 100, IsActive: true },
      }),
    ),
  );

  const nonPoolPositions = useMemo(
    () => (positionsQuery.data?.items ?? []).filter((pos) => Number(pos.headcount) === 1),
    [positionsQuery.data?.items],
  );

  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const leadershipQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitLeadershipChainQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const serverEditValues = useMemo<OuFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<OuFormState>({
    draftKey: 'organization-unit',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved organization unit draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const moveMutation = useMutation({
    ...moveOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.move, () => setMoveTarget(null)),
  });
  const assignManagerMutation = useMutation({
    ...assignOrganizationUnitManagerPositionMutationOptions(),
    ...mutationHandlers(messages.assignManager),
  });
  const deleteMutation = useMutation({
    ...deleteOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.remove),
    onSuccess: (_data, variables) => {
      mutationHandlers(messages.remove, () => {
        setDeleteTarget(null);
        if (inspectRefId && inspectRefId === variables.path.refId) {
          updateSearch({ inspectId: undefined }, true);
        }
      }).onSuccess();
    },
  });
  const activateMutation = useMutation({
    ...activateOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateOrganizationUnitMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const unitTypes = unitTypesQuery.data ?? [];
  const legalEntities = legalEntitiesQuery.data?.items ?? [];

  const blockedParentIds = useMemo(() => {
    const targetId = editingRefId ?? moveTarget?.refId;
    if (!targetId) return new Set<string>();
    return collectDescendantIds(targetId, allOus);
  }, [editingRefId, moveTarget?.refId, allOus]);

  const availableParentOptions = useMemo(
    () => allOus.filter((ou) => !blockedParentIds.has(ou.refId)),
    [allOus, blockedParentIds],
  );

  const linkToCreatePosition = useCallback(
    (orgUnitRefId: string, legalEntityRefId?: string | null) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: 'organization', menuId: 'positions' },
        search: {
          section: 'common',
          legalEntityRefId: legalEntityRefId || undefined,
          orgUnitRefId,
          action: 'create',
        },
      });
    },
    [navigate],
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const common = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      typeRefId: form.typeRefId,
      costCenterRefId: emptyToNull(form.costCenterRefId),
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const res = validateWithZod(updateOrganizationUnitBodySchema, common, REQUIRED_FIELDS);
      if (!res.success) return dialog.setErrors(res.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      if (form.parentRefId && blockedParentIds.has(form.parentRefId)) {
        return dialog.setErrors({ parentRefId: 'Circular parent reference is not allowed.' });
      }
      const res = validateWithZod(
        createOrganizationUnitBodySchema,
        {
          ...common,
          parentRefId: emptyToNull(form.parentRefId),
          // Child node cannot add legalEntityRefId if parent already has it
          legalEntityRefId: parentHasLegalEntity ? null : emptyToNull(form.legalEntityRefId),
          managerRefId: emptyToNull(form.managerRefId),
          allowExternalManager: form.allowExternalManager,
        },
        REQUIRED_FIELDS,
      );
      if (!res.success) return dialog.setErrors(res.errors);
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_OUS;
  const { mutate: activateOu } = activateMutation;
  const { mutate: deactivateOu } = deactivateMutation;

  const columns = useMemo<ColumnDef<OrganizationUnitSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      {
        accessorKey: 'name',
        header: 'Organization Unit',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">
              {row.original.parentName ? `Parent: ${row.original.parentName}` : 'Root Unit'}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'typeCode',
        header: 'Type',
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex cursor-help focus:outline-none">
                <Badge variant="outline">{row.original.typeCode}</Badge>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <div className="space-y-0.5">
                <p className="font-medium">{row.original.typeName}</p>
                <p className="text-[11px] opacity-80">Level {String(row.original.typeLevel)}</p>
              </div>
            </TooltipContent>
          </Tooltip>
        ),
      },
      {
        accessorKey: 'managerTitle',
        header: 'Manager Position',
        cell: ({ row }) =>
          row.original.managerCode ? (
            <span className="text-xs">
              <span className="font-mono font-medium">{row.original.managerCode}</span> ·{' '}
              {row.original.managerTitle}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">Vacant</span>
          ),
      },
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Can I="create" a="Position">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => linkToCreatePosition(item.refId, item.legalEntityRefId)}
              title="Create Position in this OU"
            >
              <UserPlus className="size-3.5" />
              <span className="hidden xl:inline">+ Position</span>
            </Button>
          </Can>
          <Can I="update" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => {
                setMoveTarget(item);
                setMoveParentId(item.parentRefId ?? '');
              }}
              title="Move OU"
            >
              <Move className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => openEdit(item.refId, summaryToFormState(item))}
              title="Edit"
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                item.isActive
                  ? deactivateOu({ path: { refId: item.refId } })
                  : activateOu({ path: { refId: item.refId } })
              }
              title={item.isActive ? 'Deactivate' : 'Activate'}
            >
              <Power className="size-3.5" />
            </Button>
          </Can>
          <Can I="delete" a={CASL_SUBJECT}>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setDeleteTarget(item)}
              title="Delete"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </Can>
        </div>
      )),
    ],
    [activateOu, deactivateOu, linkToCreatePosition, openEdit],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'legalEntity',
        label: 'legal entities',
        value: legalEntityFilter,
        onChange: (val) => applyFilterPatch({ legalEntityRefId: val || undefined }),
        options: legalEntities.map((le) => ({
          label: `${le.code} · ${le.legalName}`,
          value: le.refId,
        })),
      },
    ],
    [legalEntityFilter, legalEntities, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage organization hierarchy, inherited legal entities, same-entity cost centers, and non-pool managers."
        meta={
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} units`}
            sectionTitle={sectionTitle}
            hasCreateDraft={draft.hasCreateDraft}
          />
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Tabs
              value={viewMode}
              onValueChange={(v) => updateSearch({ tab: v === 'tree' ? 'tree' : undefined }, true)}
            >
              <TabsList className="h-8">
                <TabsTrigger value="list" className="text-xs">
                  Table
                </TabsTrigger>
                <TabsTrigger value="tree" className="text-xs">
                  <GitBranch className="mr-1 size-3" />
                  Tree
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Can I="create" a={CASL_SUBJECT}>
              <Button size="sm" onClick={dialog.openCreate}>
                <Plus className="size-3.5" />
                New Organization Unit
              </Button>
            </Can>
          </div>
        }
      />

      <Panel
        title={viewMode === 'list' ? 'Organization Units' : 'Organization Hierarchy Tree'}
        actions={
          viewMode === 'tree' ? (
            <Select
              value={legalEntityFilter}
              onChange={(e) => applyFilterPatch({ legalEntityRefId: e.target.value || undefined })}
              className="h-8 w-full text-xs sm:w-44"
            >
              <option value="">All legal entities</option>
              {legalEntities.map((le) => (
                <option key={le.refId} value={le.refId}>
                  {le.code} · {le.legalName}
                </option>
              ))}
            </Select>
          ) : undefined
        }
      >
        {viewMode === 'list' ? (
          <OrgDataTable
            data={items}
            columns={columns}
            search={{
              value: keyword,
              onChange: setKeyword,
              placeholder: 'Search code or name…',
            }}
            filters={tableFilters}
            isLoading={listQuery.isLoading}
            isError={listQuery.isError}
            error={listQuery.error as Error | null}
            onRetry={() => void listQuery.refetch()}
            emptyIcon="Network"
            emptyTitle="No organization units"
            emptyDescription="Create organization units to structure departments and reporting lines."
            onRowClick={(row) => updateSearch({ inspectId: row.refId }, false)}
            pagination={toGridPagination(listQuery.data)}
            getRowId={(row) => row.refId}
          />
        ) : (
          <div className="space-y-2">
            {treeQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">Loading organization tree…</p>
            ) : !treeLegalEntityId ? (
              <p className="text-xs text-muted-foreground">
                Create or select a legal entity to view its organization tree.
              </p>
            ) : (treeQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No organization units found for this legal entity.
              </p>
            ) : (
              (treeQuery.data ?? []).map((node) => (
                <OrganizationTreeBranch
                  key={node.refId}
                  node={node}
                  depth={0}
                  legalEntityRefId={treeLegalEntityId}
                  onInspect={(refId) => updateSearch({ inspectId: refId }, false)}
                  onCreatePosition={linkToCreatePosition}
                />
              ))
            )}
          </div>
        )}
      </Panel>

      <OuInspectSheet
        inspectRefId={inspectRefId}
        detail={detailQuery.data}
        leadershipChain={leadershipQuery.data}
        nonPoolPositions={nonPoolPositions}
        onCreatePosition={linkToCreatePosition}
        onAssignManager={(refId, managerRefId) =>
          assignManagerMutation.mutate({
            path: { refId },
            body: { managerRefId, allowExternalManager: false },
          })
        }
        onClose={() => updateSearch({ inspectId: undefined }, true)}
        onCopyDeepLink={copyDeepLink}
      />

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Organization Unit' : 'Create Organization Unit'}
        description="Child nodes inherit legal entity from parent; cost centers are scoped to the same legal entity."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Code"
            required
            error={dialog.errors.code}
            value={form.code}
            onChange={(value) => setField('code', value)}
            placeholder="OU-ENG"
          />
          <FormField label="Unit Type" required error={dialog.errors.typeRefId}>
            <Select value={form.typeRefId} onChange={(e) => setField('typeRefId', e.target.value)}>
              <option value="">Select type…</option>
              {unitTypes.map((ut) => (
                <option key={ut.refId} value={ut.refId}>
                  {ut.code} · {ut.name} (L{String(ut.level)})
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
          />
        </div>

        {!isEditing ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Parent OU" error={dialog.errors.parentRefId}>
              <Select
                value={form.parentRefId}
                onChange={(e) => {
                  const nextParentId = e.target.value;
                  const inheritedLe = resolveAncestorLegalEntity(nextParentId, allOus);
                  dialog.setForm((f) => ({
                    ...f,
                    parentRefId: nextParentId,
                    legalEntityRefId: nextParentId ? inheritedLe || f.legalEntityRefId : '',
                    costCenterRefId: '',
                  }));
                }}
              >
                <option value="">None (Root)</option>
                {availableParentOptions.map((ou) => (
                  <option key={ou.refId} value={ou.refId}>
                    {ou.code} · {ou.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField
              label="Legal Entity"
              error={dialog.errors.legalEntityRefId}
              hint={
                parentHasLegalEntity
                  ? 'Inherited from parent OU (cannot override on child node).'
                  : undefined
              }
            >
              <Select
                value={effectiveLegalEntityRefId}
                disabled={parentHasLegalEntity}
                onChange={(e) =>
                  dialog.setForm((f) => ({
                    ...f,
                    legalEntityRefId: e.target.value,
                    costCenterRefId: '',
                  }))
                }
              >
                <option value="">None</option>
                {legalEntities.map((le) => (
                  <option key={le.refId} value={le.refId}>
                    {le.code} · {le.legalName}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        ) : null}

        <FormField
          label="Default Cost Center"
          error={dialog.errors.costCenterRefId}
          hint={
            effectiveLegalEntityRefId
              ? 'Filtered to cost centers in the same legal entity.'
              : 'Select a legal entity to choose a default cost center.'
          }
        >
          <Select
            value={form.costCenterRefId}
            disabled={!effectiveLegalEntityRefId}
            onChange={(e) => setField('costCenterRefId', e.target.value)}
          >
            <option value="">None</option>
            {(costCentersQuery.data?.items ?? []).map((cc) => (
              <option key={cc.refId} value={cc.refId}>
                {cc.code} · {cc.name}
              </option>
            ))}
          </Select>
        </FormField>

        {!isEditing ? (
          <>
            <FormField
              label="Manager Position (Non-Pool Only)"
              error={dialog.errors.managerRefId}
              hint="Only single-incumbent (non-pool) positions are selectable."
            >
              <Select
                value={form.managerRefId}
                onChange={(e) => setField('managerRefId', e.target.value)}
              >
                <option value="">Vacant</option>
                {nonPoolPositions.map((pos) => (
                  <option key={pos.refId} value={pos.refId}>
                    {pos.code} · {pos.title}
                  </option>
                ))}
              </Select>
            </FormField>

            <OrgSwitchField
              label="Allow External Manager"
              checked={form.allowExternalManager}
              onCheckedChange={(checked) => setField('allowExternalManager', checked)}
            />
          </>
        ) : null}

        <OrgTextareaField
          label="Description"
          rows={2}
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
        />
      </OrgFormDialog>

      <MoveOuDialog
        target={moveTarget}
        parentId={moveParentId}
        onParentChange={setMoveParentId}
        options={availableParentOptions}
        isPending={moveMutation.isPending}
        onClose={() => setMoveTarget(null)}
        onConfirm={() => {
          if (!moveTarget) return;
          if (moveParentId && blockedParentIds.has(moveParentId)) {
            toast.error('Circular parent reference is not allowed');
            return;
          }
          moveMutation.mutate({
            path: { refId: moveTarget.refId },
            body: { parentRefId: emptyToNull(moveParentId) },
          });
        }}
      />

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Organization Unit"
        description={`Delete "${deleteTarget?.name ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Sub-components                                                              */
/* -------------------------------------------------------------------------- */

function OrganizationTreeBranch({
  node,
  depth,
  legalEntityRefId,
  onInspect,
  onCreatePosition,
}: {
  node: OrganizationTreeNodeResponse;
  depth: number;
  legalEntityRefId: string;
  onInspect: (refId: string) => void;
  onCreatePosition: (refId: string, legalEntityRefId: string) => void;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children.length > 0;

  return (
    <div className="space-y-1">
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/70 bg-card px-3 py-2 transition-colors hover:bg-muted/35"
        style={{ marginLeft: `${Math.min(depth, 6) * 16}px` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="grid size-6 shrink-0 place-items-center rounded hover:bg-muted"
              aria-label={expanded ? 'Collapse unit' : 'Expand unit'}
            >
              {expanded ? (
                <ChevronDown className="size-3.5 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-3.5 text-muted-foreground" />
              )}
            </button>
          ) : (
            <span className="inline-block size-6 shrink-0" />
          )}
          <button type="button" onClick={() => onInspect(node.refId)} className="min-w-0 text-left">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs font-semibold text-foreground">{node.code}</span>
              <span className="truncate text-sm font-medium text-foreground">{node.name}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex cursor-help">
                    <Badge variant="outline" className="text-[10px]">
                      {node.typeCode}
                    </Badge>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-0.5">
                    <p className="font-medium">{node.typeName}</p>
                    <p className="text-[11px] opacity-80">Level {String(node.typeLevel)}</p>
                  </div>
                </TooltipContent>
              </Tooltip>
              <StatusPill status={node.isActive ? 'Active' : 'Inactive'} />
            </div>
            <div className="text-[11px] text-muted-foreground">
              {node.managerTitle
                ? `Manager: ${node.managerCode ?? ''} · ${node.managerTitle}`
                : 'Manager: Vacant'}
            </div>
          </button>
        </div>

        <Can I="create" a="Position">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onCreatePosition(node.refId, legalEntityRefId)}
          >
            <UserPlus className="size-3.5" />
            <span className="hidden sm:inline">+ Position</span>
          </Button>
        </Can>
      </div>

      {hasChildren && expanded ? (
        <div className="space-y-1">
          {node.children.map((child) => (
            <OrganizationTreeBranch
              key={child.refId}
              node={child}
              depth={depth + 1}
              legalEntityRefId={legalEntityRefId}
              onInspect={onInspect}
              onCreatePosition={onCreatePosition}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

function OuInspectSheet({
  inspectRefId,
  detail,
  leadershipChain,
  nonPoolPositions,
  onCreatePosition,
  onAssignManager,
  onClose,
  onCopyDeepLink,
}: {
  inspectRefId: string;
  detail: OrganizationUnitDetailResponse | undefined;
  leadershipChain: OrganizationUnitLeadershipChainResponse | undefined;
  nonPoolPositions: PositionSummaryResponse[];
  onCreatePosition: (refId: string, legalEntityRefId?: string | null) => void;
  onAssignManager: (refId: string, managerRefId: string | null) => void;
  onClose: () => void;
  onCopyDeepLink: () => void;
}) {
  return (
    <Sheet open={Boolean(inspectRefId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border/70 px-6 py-4">
          <SheetTitle className="flex items-center gap-2">
            <Network className="size-4 text-primary" />
            {detail?.name ?? 'Organization Unit'}
          </SheetTitle>
          <SheetDescription>
            {detail ? `${detail.code} · ${detail.intlName}` : 'Loading…'}
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 py-4">
          {detail ? (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Can I="create" a="Position">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onCreatePosition(detail.refId, detail.legalEntityRefId)}
                  >
                    <UserPlus className="size-3.5" />
                    Create Position in OU
                  </Button>
                </Can>
              </div>

              <div className="space-y-2 rounded-lg border border-border/70 p-3">
                <InfoRow label="Unit Type" value={`${detail.type.code} · ${detail.type.name}`} />
                <InfoRow
                  label="Legal Entity Ref"
                  value={detail.legalEntityRefId ?? 'Inherited / None'}
                />
                <InfoRow
                  label="Default Cost Center Ref"
                  value={detail.costCenterRefId ?? '—'}
                />
                <InfoRow
                  label="Manager Position"
                  value={
                    detail.managerRefId
                      ? `${detail.managerCode ?? ''} · ${detail.managerTitle ?? ''}`
                      : 'Vacant'
                  }
                />
                <InfoRow label="Hierarchy Depth" value={String(detail.depth)} />
              </div>

              <Can I="update" a={CASL_SUBJECT}>
                <div className="space-y-2 rounded-lg border border-border/70 p-3">
                  <p className="text-xs font-semibold text-foreground">
                    Assign Manager Position (Non-Pool Only)
                  </p>
                  <Select
                    value={detail.managerRefId ?? ''}
                    onChange={(e) => onAssignManager(detail.refId, emptyToNull(e.target.value))}
                  >
                    <option value="">Vacant (No Manager)</option>
                    {nonPoolPositions.map((pos) => (
                      <option key={pos.refId} value={pos.refId}>
                        {pos.code} · {pos.title}
                      </option>
                    ))}
                  </Select>
                </div>
              </Can>

              {leadershipChain ? (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Leadership Chain
                  </h3>
                  <div className="space-y-1.5">
                    {(leadershipChain.chain ?? []).map((node) => (
                      <div
                        key={node.ouRefId}
                        className="flex items-center justify-between rounded-md border border-border/60 px-3 py-2 text-xs"
                      >
                        <span className="font-medium">
                          {node.ouCode} · {node.ouName}
                        </span>
                        <span className="text-muted-foreground">
                          {node.managerTitle ?? 'Vacant'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </ScrollArea>
        {detail ? (
          <SheetFooter className="border-t border-border/70 px-6 py-3">
            <div className="flex w-full items-center gap-2">
              <OrgCopyLinkButton variant="ghost" label="Link" onClick={onCopyDeepLink} />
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

function MoveOuDialog({
  target,
  parentId,
  onParentChange,
  options,
  isPending,
  onClose,
  onConfirm,
}: {
  target: OrganizationUnitSummaryResponse | null;
  parentId: string;
  onParentChange: (value: string) => void;
  options: OrganizationUnitSummaryResponse[];
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Move Organization Unit</DialogTitle>
          <DialogDescription>
            Select a new parent for {target?.name}. Self and descendants are excluded to prevent
            circularity.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <FormField label="New Parent OU">
            <Select value={parentId} onChange={(e) => onParentChange(e.target.value)}>
              <option value="">Root (No Parent)</option>
              {options.map((ou) => (
                <option key={ou.refId} value={ou.refId}>
                  {ou.code} · {ou.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={isPending} onClick={onConfirm}>
            Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

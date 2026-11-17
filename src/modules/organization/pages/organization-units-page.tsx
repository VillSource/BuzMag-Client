import { useEffect, useMemo, useState } from 'react';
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
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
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
import { Input } from '@/core/components/ui/input';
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
import { Switch } from '@/core/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { Textarea } from '@/core/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
  collectDescendantIds,
  ConfirmActionDialog,
  emptyToNull,
  FormField,
  OrgCopyLinkButton,
  OrgDraftStatusBar,
  validateWithZod,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgAutoDraft } from '@/modules/organization/hooks/use-org-draft-form';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import {
  scopedQueryOptions,
  useOrgInvalidate,
} from '@/modules/organization/hooks/use-org-query';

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
          <button
            type="button"
            onClick={() => onInspect(node.refId)}
            className="min-w-0 text-left"
          >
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

const EMPTY_OUS: OrganizationUnitSummaryResponse[] = [];

export default function OrganizationUnitsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const invalidate = useOrgInvalidate();
  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 20 });

  const viewMode: 'list' | 'tree' = search.tab === 'tree' ? 'tree' : 'list';
  const legalEntityFilter = search.legalEntityRefId ?? '';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<OuFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<OrganizationUnitSummaryResponse | null>(null);
  const [moveTarget, setMoveTarget] = useState<OrganizationUnitSummaryResponse | null>(null);
  const [moveParentId, setMoveParentId] = useState('');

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
        query: {
          PageSize: 100,
          IsActive: true,
        },
      }),
    ),
  );

  const nonPoolPositions = useMemo(
    () => (positionsQuery.data?.items ?? []).filter((pos) => Number(pos.headcount) === 1),
    [positionsQuery.data?.items],
  );

  const inspectRefId = search.inspectId ?? '';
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
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<OuFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      code: d.code,
      name: d.name,
      intlName: d.intlName,
      typeRefId: d.type.refId,
      parentRefId: d.parentRefId ?? '',
      legalEntityRefId: d.legalEntityRefId ?? '',
      costCenterRefId: d.costCenterRefId ?? '',
      managerRefId: d.managerRefId ?? '',
      allowExternalManager: false,
      description: d.description ?? '',
    };
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<OuFormState>({
    draftKey: 'organization-unit',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved organization unit draft restored from IndexedDB.',
  });

  useEffect(() => {
    if (search.action !== 'create') return;
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    if (search.legalEntityRefId) {
      setForm((f) => ({ ...f, legalEntityRefId: search.legalEntityRefId ?? f.legalEntityRefId }));
    }
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, search.legalEntityRefId, editingRefId, updateSearch]);

  const leadershipQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getOrganizationUnitLeadershipChainQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const createMutation = useMutation({
    ...createOrganizationUnitMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/organization-units');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateOrganizationUnitMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/organization-units');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const moveMutation = useMutation({
    ...moveOrganizationUnitMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit moved');
      setMoveTarget(null);
      void invalidate('/api/v1/organizations/organization-units');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to move'),
  });

  const assignManagerMutation = useMutation({
    ...assignOrganizationUnitManagerPositionMutationOptions(),
    onSuccess: () => {
      toast.success('Manager position updated');
      void invalidate('/api/v1/organizations/organization-units');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to assign manager'),
  });

  const deleteMutation = useMutation({
    ...deleteOrganizationUnitMutationOptions(),
    onSuccess: (_data, variables) => {
      toast.success('Organization unit deleted');
      setDeleteTarget(null);
      if (inspectRefId && inspectRefId === variables.path.refId) {
        updateSearch({ inspectId: undefined }, true);
      }
      void invalidate('/api/v1/organizations/organization-units');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activateOrganizationUnitMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit activated');
      void invalidate('/api/v1/organizations/organization-units');
    },
  });

  const deactivateMutation = useMutation({
    ...deactivateOrganizationUnitMutationOptions(),
    onSuccess: () => {
      toast.success('Organization unit deactivated');
      void invalidate('/api/v1/organizations/organization-units');
    },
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

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: OrganizationUnitSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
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
    });
    setErrors({});
    setDialogOpen(true);
  };

  const linkToCreatePosition = (ou: OrganizationUnitSummaryResponse) => {
    navigate({
      to: '/$moduleId/$menuId',
      params: { moduleId: 'organization', menuId: 'positions' },
      search: {
        section: 'common',
        legalEntityRefId: ou.legalEntityRefId ?? undefined,
        orgUnitRefId: ou.refId,
        action: 'create',
      },
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRefId) {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        typeRefId: form.typeRefId,
        costCenterRefId: emptyToNull(form.costCenterRefId),
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(updateOrganizationUnitBodySchema, payload, [
        'code',
        'name',
        'intlName',
        'typeRefId',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      if (form.parentRefId && blockedParentIds.has(form.parentRefId)) {
        setErrors({ parentRefId: 'Circular parent reference is not allowed.' });
        return;
      }
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        typeRefId: form.typeRefId,
        parentRefId: emptyToNull(form.parentRefId),
        // Child node cannot add legalEntityRefId if parent already has it
        legalEntityRefId: parentHasLegalEntity ? null : emptyToNull(form.legalEntityRefId),
        costCenterRefId: emptyToNull(form.costCenterRefId),
        managerRefId: emptyToNull(form.managerRefId),
        allowExternalManager: form.allowExternalManager,
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(createOrganizationUnitBodySchema, payload, [
        'code',
        'name',
        'intlName',
        'typeRefId',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_OUS;
  const { mutate: activateOu } = activateMutation;
  const { mutate: deactivateOu } = deactivateMutation;

  const columns = useMemo<ColumnDef<OrganizationUnitSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
        ),
      },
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
      {
        accessorKey: 'isActive',
        header: 'Status',
        cell: ({ row }) => (
          <StatusPill status={row.original.isActive ? 'Active' : 'Inactive'} />
        ),
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <Can I="create" a="Position">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => linkToCreatePosition(row.original)}
                title="Create Position in this OU"
              >
                <UserPlus className="size-3.5" />
                <span className="hidden xl:inline">+ Position</span>
              </Button>
            </Can>
            <Can I="update" a="OrganizationUnit">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setMoveTarget(row.original);
                  setMoveParentId(row.original.parentRefId ?? '');
                }}
                title="Move OU"
              >
                <Move className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivateOu({ path: { refId: row.original.refId } })
                    : activateOu({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="OrganizationUnit">
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-destructive hover:text-destructive"
                onClick={() => setDeleteTarget(row.original)}
                title="Delete"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </Can>
          </div>
        ),
      },
    ],
    [activateOu, deactivateOu],
  );

  const detail = detailQuery.data;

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
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} units
            </Badge>
            <Badge variant="secondary" className="normal-case tracking-normal">
              {sectionTitle}
            </Badge>
            {draft.hasCreateDraft ? (
              <Badge variant="info" className="normal-case tracking-normal">
                Saved draft
              </Badge>
            ) : null}
          </>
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
            <Can I="create" a="OrganizationUnit">
              <Button size="sm" onClick={openCreate}>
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
            pagination={{
              pageNumber: Number(listQuery.data?.pageNumber ?? pageNumber),
              pageSize: clampGridPageSize(Number(listQuery.data?.pageSize ?? pageSize)),
              totalCount: Number(listQuery.data?.totalCount ?? 0),
              totalPages: Number(listQuery.data?.totalPages ?? 1),
              onPageChange: setPageNumber,
              onPageSizeChange: (nextSize) => {
                setPageSize(nextSize);
                setPageNumber(1);
              },
            }}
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
                  onCreatePosition={(orgUnitRefId, leId) =>
                    navigate({
                      to: '/$moduleId/$menuId',
                      params: { moduleId: 'organization', menuId: 'positions' },
                      search: {
                        section: 'common',
                        legalEntityRefId: leId || undefined,
                        orgUnitRefId,
                        action: 'create',
                      },
                    })
                  }
                />
              ))
            )}
          </div>
        )}
      </Panel>

      {/* Inspect OU Sheet */}
      <Sheet
        open={Boolean(inspectRefId)}
        onOpenChange={(open) => !open && updateSearch({ inspectId: undefined }, true)}
      >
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
                      onClick={() => {
                        navigate({
                          to: '/$moduleId/$menuId',
                          params: { moduleId: 'organization', menuId: 'positions' },
                          search: {
                            section: 'common',
                            legalEntityRefId: detail.legalEntityRefId ?? undefined,
                            orgUnitRefId: detail.refId,
                            action: 'create',
                          },
                        });
                      }}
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

                <Can I="update" a="OrganizationUnit">
                  <div className="space-y-2 rounded-lg border border-border/70 p-3">
                    <p className="text-xs font-semibold text-foreground">
                      Assign Manager Position (Non-Pool Only)
                    </p>
                    <Select
                      value={detail.managerRefId ?? ''}
                      onChange={(e) =>
                        assignManagerMutation.mutate({
                          path: { refId: detail.refId },
                          body: {
                            managerRefId: emptyToNull(e.target.value),
                            allowExternalManager: false,
                          },
                        })
                      }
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

                {leadershipQuery.data ? (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Leadership Chain
                    </h3>
                    <div className="space-y-1.5">
                      {(leadershipQuery.data.chain ?? []).map((node) => (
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
                <OrgCopyLinkButton variant="ghost" label="Link" onClick={copyDeepLink} />
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto"
                  onClick={() => updateSearch({ inspectId: undefined }, true)}
                >
                  Close
                </Button>
              </div>
            </SheetFooter>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Create / Edit OU Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingRefId ? 'Edit Organization Unit' : 'Create Organization Unit'}
            </DialogTitle>
            <DialogDescription>
              Child nodes inherit legal entity from parent; cost centers are scoped to the same legal entity.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Code" required error={errors.code}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="OU-ENG"
                />
              </FormField>
              <FormField label="Unit Type" required error={errors.typeRefId}>
                <Select
                  value={form.typeRefId}
                  onChange={(e) => setForm((f) => ({ ...f, typeRefId: e.target.value }))}
                >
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
              <FormField label="Name" required error={errors.name}>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                />
              </FormField>
            </div>

            {!editingRefId ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Parent OU" error={errors.parentRefId}>
                  <Select
                    value={form.parentRefId}
                    onChange={(e) => {
                      const nextParentId = e.target.value;
                      const inheritedLe = resolveAncestorLegalEntity(nextParentId, allOus);
                      setForm((f) => ({
                        ...f,
                        parentRefId: nextParentId,
                        legalEntityRefId: nextParentId ? (inheritedLe || f.legalEntityRefId) : '',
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
                  error={errors.legalEntityRefId}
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
                      setForm((f) => ({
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
              error={errors.costCenterRefId}
              hint={
                effectiveLegalEntityRefId
                  ? 'Filtered to cost centers in the same legal entity.'
                  : 'Select a legal entity to choose a default cost center.'
              }
            >
              <Select
                value={form.costCenterRefId}
                disabled={!effectiveLegalEntityRefId}
                onChange={(e) => setForm((f) => ({ ...f, costCenterRefId: e.target.value }))}
              >
                <option value="">None</option>
                {(costCentersQuery.data?.items ?? []).map((cc) => (
                  <option key={cc.refId} value={cc.refId}>
                    {cc.code} · {cc.name}
                  </option>
                ))}
              </Select>
            </FormField>

            {!editingRefId ? (
              <>
                <FormField
                  label="Manager Position (Non-Pool Only)"
                  error={errors.managerRefId}
                  hint="Only single-incumbent (non-pool) positions are selectable."
                >
                  <Select
                    value={form.managerRefId}
                    onChange={(e) => setForm((f) => ({ ...f, managerRefId: e.target.value }))}
                  >
                    <option value="">Vacant</option>
                    {nonPoolPositions.map((pos) => (
                      <option key={pos.refId} value={pos.refId}>
                        {pos.code} · {pos.title}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                  <span className="text-xs font-medium">Allow External Manager</span>
                  <Switch
                    checked={form.allowExternalManager}
                    onCheckedChange={(checked) =>
                      setForm((f) => ({ ...f, allowExternalManager: checked }))
                    }
                  />
                </div>
              </>
            ) : null}

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </FormField>

            <OrgDraftStatusBar draft={draft} />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createMutation.isPending ||
                  updateMutation.isPending ||
                  (Boolean(editingRefId) && editDetailQuery.isLoading)
                }
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving…'
                  : editingRefId
                    ? 'Save Changes'
                    : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Move OU Dialog (non-circular parent selection) */}
      <Dialog open={Boolean(moveTarget)} onOpenChange={(open) => !open && setMoveTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Move Organization Unit</DialogTitle>
            <DialogDescription>
              Select a new parent for {moveTarget?.name}. Self and descendants are excluded to prevent circularity.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <FormField label="New Parent OU">
              <Select value={moveParentId} onChange={(e) => setMoveParentId(e.target.value)}>
                <option value="">Root (No Parent)</option>
                {availableParentOptions.map((ou) => (
                  <option key={ou.refId} value={ou.refId}>
                    {ou.code} · {ou.name}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={moveMutation.isPending}
              onClick={() => {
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
            >
              Move
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Organization Unit"
        description={`Delete "${deleteTarget?.name ?? ''}" (${deleteTarget?.code ?? ''})?`}
        confirmLabel="Delete"
        destructive
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
          }
        }}
      />
    </PageShell>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef, type GroupingState } from '@tanstack/react-table';
import { ArrowUp, ChevronRight, Pencil, Plus, Power, Trash2, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { searchCostCentersQueryOptions } from '@/core/api/generated/hooks/costCenters/useSearchCostCenters';
import { getJobGradeLookupsQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGradeLookups';
import { getJobLookupsQueryOptions } from '@/core/api/generated/hooks/jobs/useGetJobLookups';
import { searchLegalEntitiesQueryOptions } from '@/core/api/generated/hooks/legalEntities/useSearchLegalEntities';
import { searchOrganizationUnitsQueryOptions } from '@/core/api/generated/hooks/organizationUnits/useSearchOrganizationUnits';
import { activatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useActivatePosition';
import { createPositionMutationOptions } from '@/core/api/generated/hooks/positions/useCreatePosition';
import { deactivatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeactivatePosition';
import { deletePositionMutationOptions } from '@/core/api/generated/hooks/positions/useDeletePosition';
import { getPositionQueryOptions } from '@/core/api/generated/hooks/positions/useGetPosition';
import { getPositionReportingChainQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionReportingChain';
import { getPositionSubtreeQueryOptions } from '@/core/api/generated/hooks/positions/useGetPositionSubtree';
import { searchPositionsQueryOptions } from '@/core/api/generated/hooks/positions/useSearchPositions';
import { updatePositionMutationOptions } from '@/core/api/generated/hooks/positions/useUpdatePosition';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { createPositionBodySchema } from '@/core/api/generated/zod/positions/createPositionSchema';
import { updatePositionBodySchema } from '@/core/api/generated/zod/positions/updatePositionSchema';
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
import { Skeleton } from '@/core/components/ui/skeleton';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { cn } from '@/core/utils/cn';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { clampGridPageSize, OrgDataTable, type DataGridFilter } from '@/modules/organization/components/org-data-table';
import {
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

interface PositionFormState {
  legalEntityRefId: string;
  orgUnitRefId: string;
  jobRefId: string;
  jobGradeRefId: string;
  costCenterRefId: string;
  reportsToRefId: string;
  code: string;
  title: string;
  intlTitle: string;
  headcount: string;
  isLeadership: boolean;
  isActive: boolean;
  description: string;
}

const INITIAL_FORM: PositionFormState = {
  legalEntityRefId: '',
  orgUnitRefId: '',
  jobRefId: '',
  jobGradeRefId: '',
  costCenterRefId: '',
  reportsToRefId: '',
  code: '',
  title: '',
  intlTitle: '',
  headcount: '1',
  isLeadership: false,
  isActive: true,
  description: '',
};

function collectSubordinateIds(
  rootId: string,
  positions: PositionSummaryResponse[],
): Set<string> {
  const blocked = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const pos of positions) {
      if (pos.reportsToRefId && blocked.has(pos.reportsToRefId) && !blocked.has(pos.refId)) {
        blocked.add(pos.refId);
        added = true;
      }
    }
  }
  return blocked;
}

const EMPTY_POSITIONS: PositionSummaryResponse[] = [];
const EMPTY_GROUPING: GroupingState = [];

export default function PositionsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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

  const legalEntityFilter = search.legalEntityRefId ?? '';
  const orgUnitFilter = search.orgUnitRefId ?? '';
  const groupBy: 'none' | 'legalEntityName' | 'orgUnitRefId' =
    search.group === 'legalEntityName' || search.group === 'orgUnitRefId'
      ? search.group
      : 'none';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<PositionFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<PositionSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          LegalEntityRefId: legalEntityFilter || undefined,
          OrgUnitRefId: orgUnitFilter || undefined,
        },
      }),
    ),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionQueryOptions({ path: { refId: editingRefId ?? '' } }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const subtreeQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionSubtreeQueryOptions({
        path: { refId: editingRefId ?? '' },
        query: { IncludeInactive: true },
      }),
    ),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  // Full positions in the form's OU/legal entity for same-OU + circular reporting check (max PageSize 100)
  const sameOuPositionsQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchPositionsQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
          OrgUnitRefId: form.orgUnitRefId || undefined,
        },
      }),
    ),
    enabled: Boolean(form.orgUnitRefId && dialogOpen),
  });

  const legalEntitiesQuery = useQuery(
    scopedQueryOptions(scope, searchLegalEntitiesQueryOptions({ query: { PageSize: 100 } })),
  );

  const orgUnitsQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchOrganizationUnitsQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: (dialogOpen ? form.legalEntityRefId : legalEntityFilter) || undefined,
          RootOnly: false,
          VacantManagerOnly: false,
        },
      }),
    ),
  );

  const jobsQuery = useQuery(
    scopedQueryOptions(scope, getJobLookupsQueryOptions({ query: { ActiveOnly: false } })),
  );

  const gradesQuery = useQuery(
    scopedQueryOptions(scope, getJobGradeLookupsQueryOptions({ query: { activeOnly: false } })),
  );

  const costCentersQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      searchCostCentersQueryOptions({
        query: {
          PageSize: 100,
          LegalEntityRefId: form.legalEntityRefId || undefined,
        },
      }),
    ),
    enabled: Boolean(form.legalEntityRefId && dialogOpen),
  });

  const serverEditValues = useMemo<PositionFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      legalEntityRefId: d.legalEntityRefId,
      orgUnitRefId: d.orgUnitRefId ?? '',
      jobRefId: d.job.refId,
      jobGradeRefId: d.jobGrade.refId,
      costCenterRefId: d.costCenter?.refId ?? '',
      reportsToRefId: d.reportsTo?.refId ?? '',
      code: d.code,
      title: d.title,
      intlTitle: d.intlTitle,
      headcount: String(d.headcount),
      isLeadership: d.isLeadership,
      isActive: d.isActive,
      description: d.description ?? '',
    };
  }, [editingRefId, editDetailQuery.data]);

  const linkPrefillRef = useRef<{ legalEntityRefId?: string; orgUnitRefId?: string } | null>(null);
  const setFormFromDraft = useCallback((next: PositionFormState) => {
    const prefill = linkPrefillRef.current;
    if (prefill) {
      linkPrefillRef.current = null;
      setForm({
        ...next,
        ...(prefill.legalEntityRefId ? { legalEntityRefId: prefill.legalEntityRefId } : {}),
        ...(prefill.orgUnitRefId ? { orgUnitRefId: prefill.orgUnitRefId } : {}),
      });
      return;
    }
    setForm(next);
  }, []);

  const draft = useOrgAutoDraft<PositionFormState>({
    draftKey: 'position',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setFormFromDraft,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved position draft restored from IndexedDB.',
  });

  // Deep-link from Organization Units -> Create Position in same Legal Entity & OU
  useEffect(() => {
    if (search.action !== 'create') return;
    if (search.legalEntityRefId || search.orgUnitRefId) {
      linkPrefillRef.current = {
        legalEntityRefId: search.legalEntityRefId,
        orgUnitRefId: search.orgUnitRefId,
      };
    }
    setEditingRefId(null);
    setForm({
      ...INITIAL_FORM,
      legalEntityRefId: search.legalEntityRefId ?? '',
      orgUnitRefId: search.orgUnitRefId ?? '',
      jobRefId: jobsQuery.data?.[0]?.refId ?? '',
    });
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, search.legalEntityRefId, search.orgUnitRefId, jobsQuery.data, updateSearch]);

  const inspectRefId = search.inspectId ?? '';
  const detailQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const reportingChainQuery = useQuery({
    ...scopedQueryOptions(
      scope,
      getPositionReportingChainQueryOptions({ path: { refId: inspectRefId } }),
    ),
    enabled: Boolean(inspectRefId),
  });

  const createMutation = useMutation({
    ...createPositionMutationOptions(),
    onSuccess: () => {
      toast.success('Position created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/positions');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updatePositionMutationOptions(),
    onSuccess: () => {
      toast.success('Position updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/positions');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deletePositionMutationOptions(),
    onSuccess: (_data, variables) => {
      toast.success('Position deleted');
      setDeleteTarget(null);
      if (inspectRefId && inspectRefId === variables.path.refId) {
        updateSearch({ inspectId: undefined }, true);
      }
      void invalidate('/api/v1/organizations/positions');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activatePositionMutationOptions(),
    onSuccess: () => {
      toast.success('Position activated');
      void invalidate('/api/v1/organizations/positions');
    },
  });

  const deactivateMutation = useMutation({
    ...deactivatePositionMutationOptions(),
    onSuccess: () => {
      toast.success('Position deactivated');
      void invalidate('/api/v1/organizations/positions');
    },
  });

  const blockedReportingIds = useMemo(() => {
    if (!editingRefId) return new Set<string>();
    const blocked = collectSubordinateIds(editingRefId, sameOuPositionsQuery.data?.items ?? EMPTY_POSITIONS);
    for (const node of subtreeQuery.data ?? []) {
      blocked.add(node.refId);
    }
    return blocked;
  }, [editingRefId, sameOuPositionsQuery.data?.items, subtreeQuery.data]);

  // Direct reporting must be in the same OU and non-circular
  const validReportsToOptions = useMemo(() => {
    const pool = sameOuPositionsQuery.data?.items ?? EMPTY_POSITIONS;
    return pool.filter((pos) => {
      if (blockedReportingIds.has(pos.refId)) return false;
      if (form.orgUnitRefId) return pos.orgUnitRefId === form.orgUnitRefId;
      return true;
    });
  }, [form.orgUnitRefId, sameOuPositionsQuery.data?.items, blockedReportingIds]);

  const orgUnits = orgUnitsQuery.data?.items ?? [];
  const orgUnitNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ou of orgUnits) {
      map.set(ou.refId, `${ou.code} · ${ou.name}`);
    }
    return map;
  }, [orgUnits]);

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: PositionSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      legalEntityRefId: item.legalEntityRefId,
      orgUnitRefId: item.orgUnitRefId ?? '',
      jobRefId: jobsQuery.data?.find((j) => j.code === item.jobCode)?.refId ?? '',
      jobGradeRefId: gradesQuery.data?.find((g) => g.code === item.jobGradeCode)?.refId ?? '',
      costCenterRefId: '',
      reportsToRefId: item.reportsToRefId ?? '',
      code: item.code,
      title: item.title,
      intlTitle: item.intlTitle,
      headcount: String(item.headcount),
      isLeadership: item.isLeadership,
      isActive: item.isActive,
      description: '',
    });
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.reportsToRefId && blockedReportingIds.has(form.reportsToRefId)) {
      setErrors({ reportsToRefId: 'Circular reporting line is not allowed.' });
      return;
    }

    const numericHeadcount = Number(form.headcount);
    if (editingRefId) {
      const payload = {
        orgUnitRefId: form.orgUnitRefId,
        jobRefId: form.jobRefId,
        jobGradeRefId: form.jobGradeRefId,
        code: form.code.trim(),
        title: form.title.trim(),
        intlTitle: form.intlTitle.trim(),
        costCenterRefId: emptyToNull(form.costCenterRefId),
        reportsToRefId: emptyToNull(form.reportsToRefId),
        headcount: Number.isNaN(numericHeadcount) ? 1 : numericHeadcount,
        isLeadership: form.isLeadership,
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(updatePositionBodySchema, payload, [
        'orgUnitRefId',
        'jobRefId',
        'jobGradeRefId',
        'code',
        'title',
        'intlTitle',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const payload = {
        legalEntityRefId: form.legalEntityRefId,
        orgUnitRefId: form.orgUnitRefId,
        jobRefId: form.jobRefId,
        jobGradeRefId: emptyToNull(form.jobGradeRefId),
        costCenterRefId: emptyToNull(form.costCenterRefId),
        reportsToRefId: emptyToNull(form.reportsToRefId),
        code: form.code.trim(),
        title: form.title.trim(),
        intlTitle: form.intlTitle.trim(),
        headcount: Number.isNaN(numericHeadcount) ? 1 : numericHeadcount,
        isLeadership: form.isLeadership,
        isActive: form.isActive,
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(createPositionBodySchema, payload, [
        'legalEntityRefId',
        'orgUnitRefId',
        'jobRefId',
        'code',
        'title',
        'intlTitle',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_POSITIONS;
  const grouping = useMemo<GroupingState>(
    () => (groupBy === 'none' ? EMPTY_GROUPING : [groupBy]),
    [groupBy],
  );
  const { mutate: activatePosition } = activateMutation;
  const { mutate: deactivatePosition } = deactivateMutation;

  const columns = useMemo<ColumnDef<PositionSummaryResponse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold text-foreground">{row.original.code}</span>
        ),
      },
      {
        accessorKey: 'title',
        header: 'Position',
        cell: ({ row }) => (
          <div>
            <div className="flex items-center gap-1.5 font-medium text-foreground">
              <span>{row.original.title}</span>
              {row.original.isLeadership ? (
                <Badge variant="secondary" className="text-[10px]">
                  Leadership
                </Badge>
              ) : null}
            </div>
            <div className="text-xs text-muted-foreground">
              {row.original.jobCode} · {row.original.jobGradeCode}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'legalEntityName',
        header: 'Legal Entity',
        cell: ({ row }) => <span className="text-xs">{row.original.legalEntityName}</span>,
      },
      {
        accessorKey: 'orgUnitRefId',
        header: 'Organization Unit',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.orgUnitRefId
              ? (orgUnitNameMap.get(row.original.orgUnitRefId) ?? row.original.orgUnitRefId)
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'headcount',
        header: 'Headcount',
        cell: ({ row }) => (
          <Badge variant="outline" className="tabular">
            {String(row.original.headcount)}
            {Number(row.original.headcount) > 1 ? ' (Pool)' : ''}
          </Badge>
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
            <Can I="update" a="Position">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivatePosition({ path: { refId: row.original.refId } })
                    : activatePosition({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="Position">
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
    [activatePosition, deactivatePosition, orgUnitNameMap],
  );

  const detail = detailQuery.data;

  const legalEntities = legalEntitiesQuery.data?.items;

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'legalEntity',
        label: 'legal entities',
        value: legalEntityFilter,
        onChange: (val) =>
          applyFilterPatch({
            legalEntityRefId: val || undefined,
            orgUnitRefId: undefined,
          }),
        options: (legalEntities ?? []).map((le) => ({
          label: `${le.code} · ${le.legalName}`,
          value: le.refId,
        })),
        className: 'sm:w-40',
      },
      {
        id: 'orgUnit',
        label: 'OUs',
        value: orgUnitFilter,
        onChange: (val) => applyFilterPatch({ orgUnitRefId: val || undefined }),
        options: orgUnits.map((ou) => ({
          label: `${ou.code} · ${ou.name}`,
          value: ou.refId,
        })),
        className: 'sm:w-40',
      },
    ],
    [legalEntityFilter, legalEntities, orgUnitFilter, orgUnits, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage positions, headcount, and same-OU non-circular reporting lines."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} positions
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
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a="Position">
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                New Position
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Positions">
        <OrgDataTable
          data={items}
          columns={columns}
          grouping={grouping}
          search={{
            value: keyword,
            onChange: setKeyword,
            placeholder: 'Search code or title…',
          }}
          filters={tableFilters}
          toolbarEnd={
            <Select
              aria-label="Group positions"
              value={groupBy}
              onChange={(e) => {
                const val = e.target.value;
                updateSearch({ group: val === 'none' ? undefined : val }, true);
              }}
              className="h-8 w-full text-xs sm:w-40"
            >
              <option value="none">Group: None</option>
              <option value="legalEntityName">Group: Legal Entity</option>
              <option value="orgUnitRefId">Group: Org Unit</option>
            </Select>
          }
          formatGroupValue={(colId, value) => {
            if (colId === 'orgUnitRefId') {
              if (
                typeof value === 'string' &&
                value.length > 0 &&
                value !== 'null' &&
                value !== 'undefined'
              ) {
                return orgUnitNameMap.get(value) ?? value;
              }
              return 'Unassigned';
            }
            return String(value ?? 'Unassigned');
          }}
          isLoading={listQuery.isLoading}
          isError={listQuery.isError}
          error={listQuery.error as Error | null}
          onRetry={() => void listQuery.refetch()}
          emptyIcon="UserCheck"
          emptyTitle="No positions"
          emptyDescription="Create a position or adjust your legal entity / organization unit filters."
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
      </Panel>

      {/* Inspect Position Sheet */}
      <Sheet
        open={Boolean(inspectRefId)}
        onOpenChange={(open) => !open && updateSearch({ inspectId: undefined }, true)}
      >
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          <SheetHeader className="border-b border-border/70 px-6 py-4">
            <SheetTitle className="flex items-center gap-2">
              <UserCheck className="size-4 text-primary" />
              {detail?.title ?? 'Position'}
            </SheetTitle>
            <SheetDescription>
              {detail ? `${detail.code} · ${detail.intlTitle}` : 'Loading…'}
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="flex-1 px-6 py-4">
            {detail ? (
              <div className="space-y-5">
                <div className="space-y-2 rounded-lg border border-border/70 p-3">
                  <InfoRow label="Legal Entity" value={detail.legalEntityName} />
                  <InfoRow
                    label="Organization Unit"
                    value={
                      detail.orgUnitRefId
                        ? (orgUnitNameMap.get(detail.orgUnitRefId) ?? detail.orgUnitRefId)
                        : '—'
                    }
                  />
                  <InfoRow label="Job" value={`${detail.job.code} · ${detail.job.name}`} />
                  <InfoRow label="Job Grade" value={`${detail.jobGrade.code} · ${detail.jobGrade.name}`} />
                  <InfoRow
                    label="Reports To"
                    value={detail.reportsTo ? `${detail.reportsTo.code} · ${detail.reportsTo.title}` : 'Top-level'}
                  />
                  <InfoRow label="Headcount" value={String(detail.headcount)} />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Reporting Chain
                    </h3>
                    {!reportingChainQuery.isLoading &&
                    !reportingChainQuery.isError &&
                    reportingChainQuery.data ? (
                      <Badge
                        variant="outline"
                        className="text-[11px] font-normal normal-case tracking-normal tabular"
                      >
                        {reportingChainQuery.data.length}{' '}
                        {reportingChainQuery.data.length === 1 ? 'level' : 'levels'}
                      </Badge>
                    ) : null}
                  </div>

                  {reportingChainQuery.isLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-20 w-full rounded-xl" />
                      <Skeleton className="h-20 w-full rounded-xl" />
                    </div>
                  ) : reportingChainQuery.isError ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs">
                      <span className="text-muted-foreground">
                        Unable to load reporting chain.
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void reportingChainQuery.refetch()}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : (reportingChainQuery.data ?? []).length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border/75 bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                      Top-level position — no upward reporting line configured.
                    </div>
                  ) : (
                    <div className="flex flex-col">
                      {(reportingChainQuery.data ?? []).map((node, index) => {
                        const isCurrent = node.refId === detail.refId;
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
                                {!isCurrent ? (
                                  <ChevronRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                ) : null}
                              </div>
                            </div>

                            <div>
                              <div className="text-sm font-medium text-foreground">{node.title}</div>
                              {node.intlTitle && node.intlTitle !== node.title ? (
                                <div className="text-xs text-muted-foreground">{node.intlTitle}</div>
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
                            ) : (
                              <button
                                type="button"
                                onClick={() => updateSearch({ inspectId: node.refId }, false)}
                                className={cn(
                                  'group block w-full rounded-xl border border-border/75 bg-card p-3 text-left shadow-xs transition-colors',
                                  'hover:border-primary/50 hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
                                )}
                              >
                                {cardContent}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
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

      {/* Create / Edit Position Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRefId ? 'Edit Position' : 'Create Position'}</DialogTitle>
            <DialogDescription>
              Direct reporting is constrained to non-circular positions within the same Organization Unit.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Legal Entity" required error={errors.legalEntityRefId}>
                <Select
                  value={form.legalEntityRefId}
                  disabled={Boolean(editingRefId)}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      legalEntityRefId: e.target.value,
                      orgUnitRefId: '',
                      costCenterRefId: '',
                      reportsToRefId: '',
                    }))
                  }
                >
                  <option value="">Select legal entity…</option>
                  {(legalEntitiesQuery.data?.items ?? []).map((le) => (
                    <option key={le.refId} value={le.refId}>
                      {le.code} · {le.legalName}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Organization Unit" required error={errors.orgUnitRefId}>
                <Select
                  value={form.orgUnitRefId}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      orgUnitRefId: e.target.value,
                      reportsToRefId: '',
                    }))
                  }
                >
                  <option value="">Select OU…</option>
                  {orgUnits.map((ou) => (
                    <option key={ou.refId} value={ou.refId}>
                      {ou.code} · {ou.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Code" required error={errors.code}>
                <Input
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="POS-ENG-01"
                />
              </FormField>
              <FormField label="Headcount" required error={errors.headcount}>
                <Input
                  type="number"
                  min={1}
                  value={form.headcount}
                  onChange={(e) => setForm((f) => ({ ...f, headcount: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Title" required error={errors.title}>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </FormField>
              <FormField label="International Title" required error={errors.intlTitle}>
                <Input
                  value={form.intlTitle}
                  onChange={(e) => setForm((f) => ({ ...f, intlTitle: e.target.value }))}
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Job" required error={errors.jobRefId}>
                <Select
                  value={form.jobRefId}
                  onChange={(e) => setForm((f) => ({ ...f, jobRefId: e.target.value }))}
                >
                  <option value="">Select job…</option>
                  {(jobsQuery.data ?? []).map((j) => (
                    <option key={j.refId} value={j.refId}>
                      {j.code} · {j.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Job Grade" required={Boolean(editingRefId)} error={errors.jobGradeRefId}>
                <Select
                  value={form.jobGradeRefId}
                  onChange={(e) => setForm((f) => ({ ...f, jobGradeRefId: e.target.value }))}
                >
                  <option value="">Use job default</option>
                  {(gradesQuery.data ?? []).map((g) => (
                    <option key={g.refId} value={g.refId}>
                      {g.code} · {g.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                label="Reports To (Same OU)"
                error={errors.reportsToRefId}
                hint="Only non-circular positions in the same OU."
              >
                <Select
                  value={form.reportsToRefId}
                  disabled={!form.orgUnitRefId}
                  onChange={(e) => setForm((f) => ({ ...f, reportsToRefId: e.target.value }))}
                >
                  <option value="">None (Top-level)</option>
                  {validReportsToOptions.map((pos) => (
                    <option key={pos.refId} value={pos.refId}>
                      {pos.code} · {pos.title}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Cost Center" error={errors.costCenterRefId}>
                <Select
                  value={form.costCenterRefId}
                  disabled={!form.legalEntityRefId}
                  onChange={(e) => setForm((f) => ({ ...f, costCenterRefId: e.target.value }))}
                >
                  <option value="">Inherit from OU</option>
                  {(costCentersQuery.data?.items ?? []).map((cc) => (
                    <option key={cc.refId} value={cc.refId}>
                      {cc.code} · {cc.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </FormField>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                <span className="text-xs font-medium">Leadership Position</span>
                <Switch
                  checked={form.isLeadership}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, isLeadership: checked }))}
                />
              </div>
              {!editingRefId ? (
                <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                  <span className="text-xs font-medium">Active</span>
                  <Switch
                    checked={form.isActive}
                    onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                  />
                </div>
              ) : null}
            </div>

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

      <ConfirmActionDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Position"
        description={`Delete "${deleteTarget?.title ?? ''}" (${deleteTarget?.code ?? ''})?`}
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

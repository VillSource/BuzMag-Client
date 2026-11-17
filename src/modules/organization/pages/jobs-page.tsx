import { useEffect, useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getJobFamilyLookupsQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useGetJobFamilyLookups';
import { getJobGradeLookupsQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGradeLookups';
import { activateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useActivateJob';
import { createJobMutationOptions } from '@/core/api/generated/hooks/jobs/useCreateJob';
import { deactivateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useDeactivateJob';
import { deleteJobMutationOptions } from '@/core/api/generated/hooks/jobs/useDeleteJob';
import { getJobQueryOptions } from '@/core/api/generated/hooks/jobs/useGetJob';
import { searchJobsQueryOptions } from '@/core/api/generated/hooks/jobs/useSearchJobs';
import { updateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useUpdateJob';
import type { JobFamilyLookupResponse } from '@/core/api/generated/types/JobFamilyLookupResponse';
import type { JobGradeLookupResponse } from '@/core/api/generated/types/JobGradeLookupResponse';
import type { JobSummaryResponse } from '@/core/api/generated/types/JobSummaryResponse';
import { createJobBodySchema } from '@/core/api/generated/zod/jobs/createJobSchema';
import { updateJobBodySchema } from '@/core/api/generated/zod/jobs/updateJobSchema';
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
import { PageHeader, PageShell, Panel, StatusPill } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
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

interface JobFormState {
  code: string;
  name: string;
  intlName: string;
  familyRefId: string;
  jobGradeRefId: string;
  description: string;
  isActive: boolean;
}

const INITIAL_FORM: JobFormState = {
  code: '',
  name: '',
  intlName: '',
  familyRefId: '',
  jobGradeRefId: '',
  description: '',
  isActive: true,
};

const EMPTY_JOBS: JobSummaryResponse[] = [];
const EMPTY_FAMILIES: JobFamilyLookupResponse[] = [];
const EMPTY_GRADES: JobGradeLookupResponse[] = [];

export default function JobsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });

  const familyFilter = search.familyRefId ?? '';
  const gradeFilter = search.jobGradeRefId ?? '';

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<JobFormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<JobSummaryResponse | null>(null);

  const listQuery = useQuery(
    scopedQueryOptions(
      scope,
      searchJobsQueryOptions({
        query: {
          PageNumber: pageNumber,
          PageSize: clampGridPageSize(pageSize),
          Keyword: (search.q ?? '').trim() || undefined,
          FamilyRefId: familyFilter || undefined,
          JobGradeRefId: gradeFilter || undefined,
        },
      }),
    ),
  );

  const familiesQuery = useQuery(
    scopedQueryOptions(scope, getJobFamilyLookupsQueryOptions({ query: { activeOnly: false } })),
  );

  const gradesQuery = useQuery(
    scopedQueryOptions(scope, getJobGradeLookupsQueryOptions({ query: { activeOnly: false } })),
  );

  const editDetailQuery = useQuery({
    ...scopedQueryOptions(scope, getJobQueryOptions({ path: { refId: editingRefId ?? '' } })),
    enabled: Boolean(editingRefId && dialogOpen),
  });

  const serverEditValues = useMemo<JobFormState | null>(() => {
    const d = editDetailQuery.data;
    if (!editingRefId || !d || d.refId !== editingRefId) return null;
    return {
      code: d.code,
      name: d.name,
      intlName: d.intlName,
      familyRefId: d.family?.refId ?? '',
      jobGradeRefId: d.jobGrade.refId,
      description: d.description ?? '',
      isActive: d.isActive,
    };
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<JobFormState>({
    draftKey: 'job',
    open: dialogOpen,
    editingRefId,
    values: form,
    setValues: setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved job draft restored from IndexedDB.',
  });

  useEffect(() => {
    if (search.action !== 'create') return;
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [search.action, editingRefId, updateSearch]);

  const createMutation = useMutation({
    ...createJobMutationOptions(),
    onSuccess: () => {
      toast.success('Job created');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/jobs');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create'),
  });

  const updateMutation = useMutation({
    ...updateJobMutationOptions(),
    onSuccess: () => {
      toast.success('Job updated');
      draft.clearAfterSubmit();
      setDialogOpen(false);
      void invalidate('/api/v1/organizations/jobs');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update'),
  });

  const deleteMutation = useMutation({
    ...deleteJobMutationOptions(),
    onSuccess: () => {
      toast.success('Job deleted');
      setDeleteTarget(null);
      void invalidate('/api/v1/organizations/jobs');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete'),
  });

  const activateMutation = useMutation({
    ...activateJobMutationOptions(),
    onSuccess: () => {
      toast.success('Job activated');
      void invalidate('/api/v1/organizations/jobs');
    },
  });

  const deactivateMutation = useMutation({
    ...deactivateJobMutationOptions(),
    onSuccess: () => {
      toast.success('Job deactivated');
      void invalidate('/api/v1/organizations/jobs');
    },
  });

  const families = familiesQuery.data ?? EMPTY_FAMILIES;
  const grades = gradesQuery.data ?? EMPTY_GRADES;
  const gradeMap = useMemo(() => new Map(grades.map((g) => [g.refId, g])), [grades]);

  const openCreate = () => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(INITIAL_FORM);
    }
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (item: JobSummaryResponse) => {
    setEditingRefId(item.refId);
    setForm({
      code: item.code,
      name: item.name,
      intlName: item.intlName,
      familyRefId: item.familyRefId ?? '',
      jobGradeRefId: item.jobGradeRefId,
      description: '',
      isActive: item.isActive,
    });
    setErrors({});
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRefId) {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        familyRefId: emptyToNull(form.familyRefId),
        jobGradeRefId: form.jobGradeRefId,
        description: emptyToNull(form.description),
      };
      const res = validateWithZod(updateJobBodySchema, payload, [
        'code',
        'name',
        'intlName',
        'jobGradeRefId',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        intlName: form.intlName.trim(),
        familyRefId: emptyToNull(form.familyRefId),
        jobGradeRefId: form.jobGradeRefId,
        description: emptyToNull(form.description),
        isActive: form.isActive,
      };
      const res = validateWithZod(createJobBodySchema, payload, [
        'code',
        'name',
        'intlName',
        'jobGradeRefId',
      ]);
      if (!res.success) {
        setErrors(res.errors);
        return;
      }
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_JOBS;
  const { mutate: activateJob } = activateMutation;
  const { mutate: deactivateJob } = deactivateMutation;

  const columns = useMemo<ColumnDef<JobSummaryResponse, unknown>[]>(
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
        header: 'Job Title',
        cell: ({ row }) => (
          <div>
            <div className="font-medium text-foreground">{row.original.name}</div>
            <div className="text-xs text-muted-foreground">{row.original.intlName}</div>
          </div>
        ),
      },
      {
        accessorKey: 'familyName',
        header: 'Job Family',
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.familyName || '—'}</span>
        ),
      },
      {
        accessorKey: 'jobGradeCode',
        header: 'Default Grade',
        cell: ({ row }) => {
          const grade = gradeMap.get(row.original.jobGradeRefId);
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="inline-flex cursor-help focus:outline-none">
                  <Badge variant="outline">{row.original.jobGradeCode}</Badge>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <div className="space-y-0.5">
                  {grade?.name ? <p className="font-medium">{grade.name}</p> : null}
                  <p className="text-[11px] opacity-80">
                    Rank {String(row.original.jobGradeRankOrder)}
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        },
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
            <Can I="update" a="Job">
              <Button variant="ghost" size="icon-sm" onClick={() => openEdit(row.original)} title="Edit">
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  row.original.isActive
                    ? deactivateJob({ path: { refId: row.original.refId } })
                    : activateJob({ path: { refId: row.original.refId } })
                }
                title={row.original.isActive ? 'Deactivate' : 'Activate'}
              >
                <Power className="size-3.5" />
              </Button>
            </Can>
            <Can I="delete" a="Job">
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
    [activateJob, deactivateJob, gradeMap],
  );

  const tableFilters = useMemo<DataGridFilter[]>(
    () => [
      {
        id: 'family',
        label: 'families',
        value: familyFilter,
        onChange: (val) => applyFilterPatch({ familyRefId: val || undefined }),
        options: families.map((fam) => ({ label: `${fam.code} · ${fam.name}`, value: fam.refId })),
      },
      {
        id: 'grade',
        label: 'grades',
        value: gradeFilter,
        onChange: (val) => applyFilterPatch({ jobGradeRefId: val || undefined }),
        options: grades.map((g) => ({ label: `${g.code} · ${g.name}`, value: g.refId })),
      },
    ],
    [familyFilter, families, gradeFilter, grades, applyFilterPatch],
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Manage jobs in the tenant with lookups to Job Families and default Job Grades."
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal tabular">
              {String(listQuery.data?.totalCount ?? items.length)} jobs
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
            <Can I="create" a="Job">
              <Button size="sm" onClick={openCreate}>
                <Plus className="size-3.5" />
                New Job
              </Button>
            </Can>
          </>
        }
      />

      <Panel title="Jobs">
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
          emptyIcon="Briefcase"
          emptyTitle="No jobs"
          emptyDescription="Create jobs and link them to Job Families and default Job Grades."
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRefId ? 'Edit Job' : 'Create Job'}</DialogTitle>
            <DialogDescription>
              Select a Job Family and default Job Grade from the Definition lookups.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField label="Code" required error={errors.code}>
              <Input
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="JOB-SWE"
              />
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Name" required error={errors.name}>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Software Engineer"
                />
              </FormField>
              <FormField label="International Name" required error={errors.intlName}>
                <Input
                  value={form.intlName}
                  onChange={(e) => setForm((f) => ({ ...f, intlName: e.target.value }))}
                  placeholder="Software Engineer"
                />
              </FormField>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Job Family" error={errors.familyRefId}>
                <Select
                  value={form.familyRefId}
                  onChange={(e) => setForm((f) => ({ ...f, familyRefId: e.target.value }))}
                >
                  <option value="">None</option>
                  {families.map((fam) => (
                    <option key={fam.refId} value={fam.refId}>
                      {fam.code} · {fam.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Default Job Grade" required error={errors.jobGradeRefId}>
                <Select
                  value={form.jobGradeRefId}
                  onChange={(e) => setForm((f) => ({ ...f, jobGradeRefId: e.target.value }))}
                >
                  <option value="">Select grade…</option>
                  {grades.map((g) => (
                    <option key={g.refId} value={g.refId}>
                      {g.code} · {g.name} (Rank {String(g.rankOrder)})
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            <FormField label="Description" error={errors.description}>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </FormField>

            {!editingRefId ? (
              <div className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2">
                <span className="text-xs font-medium text-foreground">Active immediately</span>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                />
              </div>
            ) : null}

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
        title="Delete Job"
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

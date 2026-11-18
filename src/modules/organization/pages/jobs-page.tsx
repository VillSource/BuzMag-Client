import { useMemo, useState } from 'react';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { getJobFamilyLookupsQueryOptions } from '@/core/api/generated/hooks/jobFamilies/useGetJobFamilyLookups';
import { getJobGradeLookupsQueryOptions } from '@/core/api/generated/hooks/jobGrades/useGetJobGradeLookups';
import { activateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useActivateJob';
import { createJobMutationOptions } from '@/core/api/generated/hooks/jobs/useCreateJob';
import { deactivateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useDeactivateJob';
import { deleteJobMutationOptions } from '@/core/api/generated/hooks/jobs/useDeleteJob';
import { getJobQueryOptions } from '@/core/api/generated/hooks/jobs/useGetJob';
import { searchJobsQueryOptions } from '@/core/api/generated/hooks/jobs/useSearchJobs';
import { updateJobMutationOptions } from '@/core/api/generated/hooks/jobs/useUpdateJob';
import type { JobDetailResponse } from '@/core/api/generated/types/JobDetailResponse';
import type { JobFamilyLookupResponse } from '@/core/api/generated/types/JobFamilyLookupResponse';
import type { JobGradeLookupResponse } from '@/core/api/generated/types/JobGradeLookupResponse';
import type { JobSummaryResponse } from '@/core/api/generated/types/JobSummaryResponse';
import { createJobBodySchema } from '@/core/api/generated/zod/jobs/createJobSchema';
import { updateJobBodySchema } from '@/core/api/generated/zod/jobs/updateJobSchema';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import { Select } from '@/core/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  orgActionsColumn,
  orgCodeColumn,
  OrgDeleteDialog,
  OrgFormDialog,
  OrgHeaderMeta,
  orgNameColumn,
  OrgRowActions,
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

const CASL_SUBJECT = 'Job';
const API_PREFIX = '/api/v1/organizations/jobs';
const REQUIRED_FIELDS = ['code', 'name', 'intlName', 'jobGradeRefId'] as const;
const messages = orgCrudMessages('Job');

function summaryToFormState(item: JobSummaryResponse): JobFormState {
  return {
    code: item.code,
    name: item.name,
    intlName: item.intlName,
    familyRefId: item.familyRefId ?? '',
    jobGradeRefId: item.jobGradeRefId,
    description: '',
    isActive: item.isActive,
  };
}

function detailToFormState(detail: JobDetailResponse): JobFormState {
  return {
    code: detail.code,
    name: detail.name,
    intlName: detail.intlName,
    familyRefId: detail.family?.refId ?? '',
    jobGradeRefId: detail.jobGrade.refId,
    description: detail.description ?? '',
    isActive: detail.isActive,
  };
}

export default function JobsPage({ module, menu, sectionId, search }: WorkspacePageProps) {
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
  } = useOrgModulePage({ module, menu, sectionId, search, defaultPageSize: 15 });
  const mutationHandlers = useOrgMutationHandlers(API_PREFIX);

  const familyFilter = search.familyRefId ?? '';
  const gradeFilter = search.jobGradeRefId ?? '';

  const dialog = useOrgFormDialog({
    initialForm: INITIAL_FORM,
    action: search.action,
    updateSearch,
  });
  const { form, setField, editingRefId, isEditing, openEdit } = dialog;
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
    enabled: Boolean(editingRefId && dialog.dialogOpen),
  });

  const serverEditValues = useMemo<JobFormState | null>(() => {
    const detail = editDetailQuery.data;
    if (!editingRefId || !detail || detail.refId !== editingRefId) return null;
    return detailToFormState(detail);
  }, [editingRefId, editDetailQuery.data]);

  const draft = useOrgAutoDraft<JobFormState>({
    draftKey: 'job',
    open: dialog.dialogOpen,
    editingRefId,
    values: form,
    setValues: dialog.setForm,
    initialCreateValues: INITIAL_FORM,
    serverEditValues,
    toastDescription: 'Unsaved job draft restored from IndexedDB.',
  });

  const finishSave = () => {
    draft.clearAfterSubmit();
    dialog.closeDialog();
  };

  const createMutation = useMutation({
    ...createJobMutationOptions(),
    ...mutationHandlers(messages.create, finishSave),
  });
  const updateMutation = useMutation({
    ...updateJobMutationOptions(),
    ...mutationHandlers(messages.update, finishSave),
  });
  const deleteMutation = useMutation({
    ...deleteJobMutationOptions(),
    ...mutationHandlers(messages.remove, () => setDeleteTarget(null)),
  });
  const activateMutation = useMutation({
    ...activateJobMutationOptions(),
    ...mutationHandlers(messages.activate),
  });
  const deactivateMutation = useMutation({
    ...deactivateJobMutationOptions(),
    ...mutationHandlers(messages.deactivate),
  });

  const families = familiesQuery.data ?? EMPTY_FAMILIES;
  const grades = gradesQuery.data ?? EMPTY_GRADES;
  const gradeMap = useMemo(() => new Map(grades.map((g) => [g.refId, g])), [grades]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const fields = {
      code: form.code.trim(),
      name: form.name.trim(),
      intlName: form.intlName.trim(),
      familyRefId: emptyToNull(form.familyRefId),
      jobGradeRefId: form.jobGradeRefId,
      description: emptyToNull(form.description),
    };

    if (editingRefId) {
      const res = validateWithZod(updateJobBodySchema, fields, REQUIRED_FIELDS);
      if (!res.success) return dialog.setErrors(res.errors);
      updateMutation.mutate({ path: { refId: editingRefId }, body: res.data });
    } else {
      const res = validateWithZod(
        createJobBodySchema,
        { ...fields, isActive: form.isActive },
        REQUIRED_FIELDS,
      );
      if (!res.success) return dialog.setErrors(res.errors);
      createMutation.mutate({ body: res.data });
    }
  };

  const items = listQuery.data?.items ?? EMPTY_JOBS;
  const { mutate: activateJob } = activateMutation;
  const { mutate: deactivateJob } = deactivateMutation;

  const columns = useMemo<ColumnDef<JobSummaryResponse, unknown>[]>(
    () => [
      orgCodeColumn(),
      orgNameColumn('Job Title'),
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
      orgStatusColumn(),
      orgActionsColumn((item) => (
        <OrgRowActions
          subject={CASL_SUBJECT}
          isActive={item.isActive}
          onEdit={() => openEdit(item.refId, summaryToFormState(item))}
          onToggleActive={() =>
            item.isActive
              ? deactivateJob({ path: { refId: item.refId } })
              : activateJob({ path: { refId: item.refId } })
          }
          onDelete={() => setDeleteTarget(item)}
        />
      )),
    ],
    [activateJob, deactivateJob, gradeMap, openEdit],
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
          <OrgHeaderMeta
            countLabel={`${String(listQuery.data?.totalCount ?? items.length)} jobs`}
            sectionTitle={sectionTitle}
            hasCreateDraft={draft.hasCreateDraft}
          />
        }
        actions={
          <>
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a={CASL_SUBJECT}>
              <Button size="sm" onClick={dialog.openCreate}>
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
          pagination={toGridPagination(listQuery.data)}
          getRowId={(row) => row.refId}
        />
      </Panel>

      <OrgFormDialog
        open={dialog.dialogOpen}
        onOpenChange={dialog.setDialogOpen}
        title={isEditing ? 'Edit Job' : 'Create Job'}
        description="Select a Job Family and default Job Grade from the Definition lookups."
        onSubmit={handleSubmit}
        draft={draft}
        isEditing={isEditing}
        isSaving={createMutation.isPending || updateMutation.isPending}
        isLoadingDetail={editDetailQuery.isLoading}
      >
        <OrgTextField
          label="Code"
          required
          error={dialog.errors.code}
          value={form.code}
          onChange={(value) => setField('code', value)}
          placeholder="JOB-SWE"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <OrgTextField
            label="Name"
            required
            error={dialog.errors.name}
            value={form.name}
            onChange={(value) => setField('name', value)}
            placeholder="Software Engineer"
          />
          <OrgTextField
            label="International Name"
            required
            error={dialog.errors.intlName}
            value={form.intlName}
            onChange={(value) => setField('intlName', value)}
            placeholder="Software Engineer"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Job Family" error={dialog.errors.familyRefId}>
            <Select
              value={form.familyRefId}
              onChange={(e) => setField('familyRefId', e.target.value)}
            >
              <option value="">None</option>
              {families.map((fam) => (
                <option key={fam.refId} value={fam.refId}>
                  {fam.code} · {fam.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Default Job Grade" required error={dialog.errors.jobGradeRefId}>
            <Select
              value={form.jobGradeRefId}
              onChange={(e) => setField('jobGradeRefId', e.target.value)}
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

        <OrgTextareaField
          label="Description"
          error={dialog.errors.description}
          value={form.description}
          onChange={(value) => setField('description', value)}
        />

        {!isEditing ? (
          <OrgSwitchField
            checked={form.isActive}
            onCheckedChange={(checked) => setField('isActive', checked)}
          />
        ) : null}
      </OrgFormDialog>

      <OrgDeleteDialog
        target={deleteTarget}
        entityLabel="Job"
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate({ path: { refId: deleteTarget.refId } });
        }}
      />
    </PageShell>
  );
}

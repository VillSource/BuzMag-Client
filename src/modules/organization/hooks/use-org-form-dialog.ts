import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from 'react';
import type { WorkspaceSearch } from '@/core/utils/nav-model';

interface UseOrgFormDialogOptions<TForm> {
  initialForm: TForm;
  /** `search.action` of the current route; `'create'` opens the dialog once. */
  action: WorkspaceSearch['action'];
  updateSearch: (patch: Partial<WorkspaceSearch>, replace?: boolean) => void;
  /** Optional extra state update when opened via `?action=create`. */
  onActionCreate?: (setForm: Dispatch<SetStateAction<TForm>>) => void;
}

/**
 * Create/edit dialog state shared by Organization CRUD pages:
 * open flag, edited record id, form values, field errors and the
 * `?action=create` deep-link handshake.
 */
export function useOrgFormDialog<TForm>({
  initialForm,
  action,
  updateSearch,
  onActionCreate,
}: UseOrgFormDialogOptions<TForm>) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRefId, setEditingRefId] = useState<string | null>(null);
  const [form, setForm] = useState<TForm>(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const prepareCreate = useCallback(() => {
    if (editingRefId !== null) {
      setEditingRefId(null);
      setForm(initialForm);
    }
    setErrors({});
  }, [editingRefId, initialForm]);

  const openCreate = useCallback(() => {
    prepareCreate();
    setDialogOpen(true);
  }, [prepareCreate]);

  const openEdit = useCallback((refId: string, values: TForm) => {
    setEditingRefId(refId);
    setForm(values);
    setErrors({});
    setDialogOpen(true);
  }, []);

  const closeDialog = useCallback(() => setDialogOpen(false), []);

  const setField = useCallback(
    <K extends keyof TForm>(key: K, value: TForm[K]) =>
      setForm((previous) => ({ ...previous, [key]: value })),
    [],
  );

  useEffect(() => {
    if (action !== 'create') return;
    prepareCreate();
    onActionCreate?.(setForm);
    setDialogOpen(true);
    updateSearch({ action: undefined }, true);
  }, [action, prepareCreate, onActionCreate, updateSearch]);

  return {
    dialogOpen,
    setDialogOpen,
    closeDialog,
    editingRefId,
    isEditing: editingRefId !== null,
    form,
    setForm,
    setField,
    errors,
    setErrors,
    openCreate,
    openEdit,
  };
}

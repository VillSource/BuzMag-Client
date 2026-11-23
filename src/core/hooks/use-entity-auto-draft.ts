import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { get, set } from 'idb-keyval';
import { toast } from 'sonner';
import { useAutoDraftForm, type DraftStatus } from '@/core/hooks/use-auto-draft-form';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';

export interface UseEntityAutoDraftOptions<T> {
  draftKey: string;
  open: boolean;
  editingRefId: string | null;
  values: T;
  setValues: (next: T) => void;
  initialCreateValues: T;
  serverEditValues: T | null;
  toastDescription?: string;
}

export interface EntityAutoDraftController {
  status: DraftStatus;
  isDirty: boolean;
  hasDraft: boolean;
  hasCreateDraft: boolean;
  discardDraft: () => void;
  clearAfterSubmit: () => void;
}

/**
 * Wraps the shell's IndexedDB `useAutoDraftForm` for Create/Edit entity dialogs:
 * - Isolates drafts into `<draftKey>:create` and `<draftKey>:edit:<refId>`
 * - Prevents server edit hydration from overwriting a restored IndexedDB draft
 * - Uses server record values as the edit dirty-baseline
 * - Flushes dirty form values when closing before debounce settles, and clears after submit
 */
export function useEntityAutoDraft<T>({
  draftKey,
  open,
  editingRefId,
  values,
  setValues,
  initialCreateValues,
  serverEditValues,
  toastDescription = 'Unsaved form values restored from IndexedDB.',
}: UseEntityAutoDraftOptions<T>): EntityAutoDraftController {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const resolvedDraftKey = editingRefId ? `${draftKey}:edit:${editingRefId}` : `${draftKey}:create`;
  const createDraftKey = `${draftKey}:create`;
  const createStorageKey = `draft:${tenantId}:${userId}:${pathname}:${createDraftKey}`;

  const isEditReady = !editingRefId || serverEditValues !== null;
  const baselineValues = editingRefId ? (serverEditValues ?? values) : initialCreateValues;

  const restoredKeyRef = useRef<string | null>(null);
  const hydratedEditKeyRef = useRef<string | null>(null);
  const toastedKeyRef = useRef<string | null>(null);
  const skipCloseFlushRef = useRef(false);
  const wasOpenRef = useRef(open);
  const snapshotRef = useRef({
    values,
    isDirty: false,
    canPersist: false,
    storageKey: '',
  });

  const handleRestore = useCallback(
    (saved: T) => {
      restoredKeyRef.current = resolvedDraftKey;
      setValues(saved);
    },
    [resolvedDraftKey, setValues],
  );

  const draft = useAutoDraftForm<T>({
    draftKey: resolvedDraftKey,
    values,
    initialValues: baselineValues,
    onRestore: handleRestore,
    enabled: open && isEditReady,
    debounceMs: 400,
  });

  const [hasCreateDraft, setHasCreateDraft] = useState(false);

  useEffect(() => {
    if (open) {
      snapshotRef.current = {
        values,
        isDirty: draft.isDirty,
        canPersist: isEditReady,
        storageKey: draft.storageKey,
      };
    }
  }, [open, values, draft.isDirty, isEditReady, draft.storageKey]);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      if (skipCloseFlushRef.current) {
        skipCloseFlushRef.current = false;
      } else {
        const snap = snapshotRef.current;
        if (snap.isDirty && snap.canPersist && snap.storageKey) {
          void set(snap.storageKey, snap.values).catch(() => undefined);
        }
      }
      restoredKeyRef.current = null;
      hydratedEditKeyRef.current = null;
      toastedKeyRef.current = null;
    }
    wasOpenRef.current = open;
  }, [open]);

  useEffect(() => {
    restoredKeyRef.current = null;
    hydratedEditKeyRef.current = null;
    toastedKeyRef.current = null;
  }, [resolvedDraftKey]);

  useEffect(() => {
    let cancelled = false;
    if (!editingRefId && (draft.status === 'saved' || draft.status === 'restored')) {
      setHasCreateDraft(true);
      return;
    }
    if (!editingRefId && draft.status === 'idle' && !draft.isDirty) {
      setHasCreateDraft(false);
      return;
    }
    void get<T>(createStorageKey)
      .then((saved) => {
        if (!cancelled) setHasCreateDraft(Boolean(saved));
      })
      .catch(() => {
        if (!cancelled) setHasCreateDraft(false);
      });
    return () => {
      cancelled = true;
    };
  }, [editingRefId, draft.status, draft.isDirty, createStorageKey, open]);

  useEffect(() => {
    if (!open || !editingRefId || !serverEditValues) return;
    if (
      restoredKeyRef.current === resolvedDraftKey ||
      draft.status === 'restored' ||
      draft.status === 'saved'
    ) {
      return;
    }
    if (draft.status === 'idle' && hydratedEditKeyRef.current !== resolvedDraftKey) {
      hydratedEditKeyRef.current = resolvedDraftKey;
      setValues(serverEditValues);
    }
  }, [open, editingRefId, serverEditValues, draft.status, resolvedDraftKey, setValues]);

  useEffect(() => {
    if (!open) return;
    if (draft.status === 'restored' && toastedKeyRef.current !== resolvedDraftKey) {
      toastedKeyRef.current = resolvedDraftKey;
      toast.info('Draft restored', { description: toastDescription });
    }
  }, [open, draft.status, resolvedDraftKey, toastDescription]);

  const discardDraft = useCallback(() => {
    skipCloseFlushRef.current = true;
    restoredKeyRef.current = null;
    hydratedEditKeyRef.current = resolvedDraftKey;
    draft.clearDraft();
    setValues(editingRefId && serverEditValues ? serverEditValues : initialCreateValues);
    if (!editingRefId) setHasCreateDraft(false);
  }, [resolvedDraftKey, draft, setValues, editingRefId, serverEditValues, initialCreateValues]);

  const clearAfterSubmit = useCallback(() => {
    skipCloseFlushRef.current = true;
    restoredKeyRef.current = null;
    hydratedEditKeyRef.current = null;
    draft.clearDraft();
    setValues(initialCreateValues);
    if (!editingRefId) setHasCreateDraft(false);
  }, [draft, setValues, initialCreateValues, editingRefId]);

  return {
    status: draft.status,
    isDirty: draft.isDirty,
    hasDraft: draft.hasDraft,
    hasCreateDraft,
    discardDraft,
    clearAfterSubmit,
  };
}

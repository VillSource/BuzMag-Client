import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { del, get, set } from 'idb-keyval';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';

export type DraftStatus = 'loading' | 'idle' | 'saving' | 'saved' | 'restored' | 'error';

interface AutoDraftOptions<T> {
  draftKey: string;
  values: T;
  initialValues: T;
  onRestore: (values: T) => void;
  enabled?: boolean;
  debounceMs?: number;
}

/**
 * IndexedDB autosave for dirty forms.
 *
 * Drafts are namespaced by tenant, user and route so switching tenants can never
 * surface another tenant's unsaved data, and they are removed on successful save.
 */
export function useAutoDraftForm<T>({
  draftKey,
  values,
  initialValues,
  onRestore,
  enabled = true,
  debounceMs = 500,
}: AutoDraftOptions<T>) {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  const storageKey = 'draft:' + tenantId + ':' + userId + ':' + pathname + ':' + draftKey;

  const [status, setStatus] = useState<DraftStatus>('loading');
  const restoredRef = useRef(false);
  const onRestoreRef = useRef(onRestore);
  const valuesRef = useRef(values);

  onRestoreRef.current = onRestore;
  valuesRef.current = values;

  useEffect(() => {
    let cancelled = false;
    restoredRef.current = false;
    setStatus('loading');

    get<T>(storageKey)
      .then((saved) => {
        if (cancelled) return;
        if (saved) {
          onRestoreRef.current(saved);
          setStatus('restored');
        } else {
          setStatus('idle');
        }
        restoredRef.current = true;
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  const serialized = JSON.stringify(values);
  const initialSerialized = JSON.stringify(initialValues);
  const isDirty = serialized !== initialSerialized;

  useEffect(() => {
    if (!enabled || !restoredRef.current || !isDirty) return;
    setStatus('saving');
    const timer = window.setTimeout(() => {
      set(storageKey, valuesRef.current)
        .then(() => setStatus('saved'))
        .catch(() => setStatus('error'));
    }, debounceMs);

    return () => window.clearTimeout(timer);
  }, [serialized, enabled, isDirty, storageKey, debounceMs]);

  const clearDraft = useCallback(() => {
    void del(storageKey).catch(() => undefined);
    setStatus('idle');
    restoredRef.current = true;
  }, [storageKey]);

  return { status, isDirty, clearDraft, storageKey, hasDraft: status === 'restored' };
}

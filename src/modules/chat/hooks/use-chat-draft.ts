import { useCallback, useEffect, useRef, useState } from 'react';
import { del, get, set } from 'idb-keyval';
import { useChatScope } from '@/modules/chat/hooks/use-chat-scope';

/**
 * Per-channel & per-thread IndexedDB draft persistence with async stale-hydration guard.
 */
export function useChatDraft(channelId: string | undefined, threadId?: string | null) {
  const scope = useChatScope();
  const draftKey = channelId
    ? `buzmag:chat-draft:${scope.tenantId}:${scope.effectiveUserId}:${channelId}:${threadId ?? 'root'}`
    : null;

  const [value, setValue] = useState('');
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const activeKeyRef = useRef<string | null>(draftKey);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeKeyRef.current = draftKey;
    setValue('');
    setHasRestoredDraft(false);
    setIsSaving(false);

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (!draftKey) return;

    let cancelled = false;
    void get<string>(draftKey)
      .then((stored) => {
        if (cancelled || activeKeyRef.current !== draftKey) return;
        if (typeof stored === 'string' && stored.length > 0) {
          setValue(stored);
          setHasRestoredDraft(true);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [draftKey]);

  const updateValue = useCallback(
    (next: string) => {
      setValue(next);
      setHasRestoredDraft(false);

      if (!draftKey) return;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }

      setIsSaving(true);
      const targetKey = draftKey;
      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        if (activeKeyRef.current !== targetKey) return;
        const op = next.trim().length > 0 ? set(targetKey, next) : del(targetKey);
        void op
          .catch(() => undefined)
          .finally(() => {
            if (activeKeyRef.current === targetKey) {
              setIsSaving(false);
            }
          });
      }, 250);
    },
    [draftKey],
  );

  const clearDraft = useCallback(() => {
    setValue('');
    setHasRestoredDraft(false);
    setIsSaving(false);
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (draftKey) {
      void del(draftKey).catch(() => undefined);
    }
  }, [draftKey]);

  return {
    value,
    setValue: updateValue,
    clearDraft,
    hasRestoredDraft,
    isSaving,
  };
}

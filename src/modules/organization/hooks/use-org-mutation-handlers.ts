import { useCallback } from 'react';
import { toast } from 'sonner';
import { useOrgInvalidate } from '@/modules/organization/hooks/use-org-query';

export interface OrgMutationMessages {
  success: string;
  failure: string;
}

/** Toast copy for the standard CRUD + activate/deactivate mutations of one entity. */
export function orgCrudMessages(entityLabel: string) {
  return {
    create: { success: `${entityLabel} created`, failure: 'Failed to create' },
    update: { success: `${entityLabel} updated`, failure: 'Failed to update' },
    remove: { success: `${entityLabel} deleted`, failure: 'Failed to delete' },
    activate: { success: `${entityLabel} activated`, failure: 'Failed to activate' },
    deactivate: { success: `${entityLabel} deactivated`, failure: 'Failed to deactivate' },
  } satisfies Record<string, OrgMutationMessages>;
}

/**
 * Builds `onSuccess` / `onError` callbacks that toast, run an optional local
 * step (close dialog, clear draft…) and invalidate the entity's API cache.
 * Spread the result into `useMutation({ ...generatedOptions(), ...handlers(...) })`.
 */
export function useOrgMutationHandlers(urlPrefix: string) {
  const invalidate = useOrgInvalidate();

  return useCallback(
    (messages: OrgMutationMessages, onDone?: () => void) => ({
      onSuccess: () => {
        toast.success(messages.success);
        onDone?.();
        void invalidate(urlPrefix);
      },
      onError: (error: unknown) =>
        toast.error(error instanceof Error ? error.message : messages.failure),
    }),
    [invalidate, urlPrefix],
  );
}

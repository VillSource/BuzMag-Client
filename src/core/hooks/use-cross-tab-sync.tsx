import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { subscribeToContextChanges } from '@/core/utils/cross-tab-broadcast';

/** Re-hydrates this tab when another tab switches tenant or impersonation. */
export function CrossTabSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    return subscribeToContextChanges((message) => {
      const state = useShellConfigStore.getState();
      if (
        state.tenantId === message.tenantId &&
        state.impersonatedUserId === message.impersonatedUserId
      ) {
        return;
      }

      state.applyRemoteContext({
        tenantId: message.tenantId,
        impersonatedUserId: message.impersonatedUserId,
      });
      queryClient.clear();
      toast.info('Workspace context updated', {
        description: 'Another tab changed the tenant or impersonation context. Caches were cleared.',
      });
    });
  }, [queryClient]);

  return null;
}

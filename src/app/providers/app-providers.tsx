import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/core/components/ui/tooltip';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { AppAuthProvider } from '@/app/providers/auth-provider';
import { QueryProvider } from '@/app/providers/query-provider';
import { AbilityProvider } from '@/app/providers/ability-provider';
import { CrossTabSync } from '@/core/hooks/use-cross-tab-sync';

function AppToaster() {
  const mode = useShellConfigStore((state) => state.mode);
  return (
    <Toaster
      theme={mode}
      position="top-right"
      richColors
      closeButton
      toastOptions={{ duration: 3600 }}
    />
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppAuthProvider>
      <QueryProvider>
        <CrossTabSync />
        <AbilityProvider>
          <TooltipProvider delayDuration={180} skipDelayDuration={250}>
            {children}
            <AppToaster />
          </TooltipProvider>
        </AbilityProvider>
      </QueryProvider>
    </AppAuthProvider>
  );
}

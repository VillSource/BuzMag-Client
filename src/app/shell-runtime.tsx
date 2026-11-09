import { useEffect, type ReactNode } from 'react';
import { useThemeSync } from '@/core/hooks/use-theme-sync';
import { useShellSSE } from '@/core/hooks/use-shell-sse';

/** Non-routing runtime effects: theme/density DOM sync + the SSE badge stream. */
export function ShellRuntime({ children }: { children: ReactNode }) {
  useThemeSync();
  useShellSSE();

  useEffect(() => {
    document.title = 'BuzMag Workspace';
  }, []);

  return <>{children}</>;
}

import { useEffect, type ReactNode } from 'react';
import { useThemeSync } from '@/core/hooks/use-theme-sync';
import { useShellSSE } from '@/core/hooks/use-shell-sse';
import { useRealtimeActivity } from '@/core/realtime/use-realtime-activity';

/** Non-routing runtime effects: theme/density DOM sync + SSE + single global SignalR hub. */
export function ShellRuntime({ children }: { children: ReactNode }) {
  useThemeSync();
  useShellSSE();
  useRealtimeActivity();

  useEffect(() => {
    document.title = 'BuzMag Workspace';
  }, []);

  return <>{children}</>;
}

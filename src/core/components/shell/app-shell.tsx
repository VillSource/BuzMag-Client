import { useEffect, useRef } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { useIsFetching } from '@tanstack/react-query';
import { ImpersonationBanner } from '@/core/components/shell/impersonation-banner';
import { MiniRail } from '@/core/components/shell/desktop/mini-rail';
import { DesktopTopBar } from '@/core/components/shell/desktop/top-bar';
import { SecondarySidebar } from '@/core/components/shell/desktop/secondary-sidebar';
import { MobileTopBar } from '@/core/components/shell/mobile/mobile-top-bar';
import { MobileSectionTabs } from '@/core/components/shell/mobile/mobile-section-tabs';
import { MobileFloatingDock } from '@/core/components/shell/mobile/mobile-floating-dock';
import { MobileMoreSheet } from '@/core/components/shell/mobile/mobile-more-sheet';
import { CommandPalette } from '@/core/components/shell/command-palette';
import { NotificationDrawer } from '@/core/components/shell/notification-drawer';
import { ShortcutsDialog } from '@/core/components/shell/shortcuts-dialog';
import { ContentBoundary } from '@/core/components/guards/error-boundaries';
import { useShellShortcuts } from '@/core/hooks/use-shell-shortcuts';
import { useUiStore } from '@/core/store/use-ui-store';
import { cn } from '@/core/utils/cn';

function FetchIndicator() {
  const fetching = useIsFetching();
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 transition-opacity duration-300',
        fetching > 0 ? 'opacity-100' : 'opacity-0',
      )}
    >
      <div className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,transparent,var(--primary),transparent)] bg-[length:45%_100%]" />
    </div>
  );
}

/** The composed 7-zone BuzMag shell. Zones are responsive twins around the outlet. */
export function AppShell() {
  const locationKey = useRouterState({
    select: (state) => state.location.pathname + (state.location.searchStr ?? ''),
  });
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const mainRef = useRef<HTMLElement | null>(null);

  useShellShortcuts();

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    useUiStore.getState().closeOverlays();
  }, [locationKey]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden text-foreground">
      <a
        href="#buzmag-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-float"
      >
        Skip to workspace content
      </a>

      <ImpersonationBanner />
      <FetchIndicator />

      <div className="flex min-h-0 flex-1 bg-rail">
        <MiniRail />
        <div className="flex min-w-0 flex-1 flex-col z-0 bg-background shadow-lg  border rounded-l-xl overflow-hidden">
          <DesktopTopBar />
          <MobileTopBar />
          <div className="flex min-h-0 flex-1">
            <SecondarySidebar />
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
              <MobileSectionTabs />
              <main
                ref={mainRef}
                id="buzmag-workspace"
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                <ContentBoundary resetKey={locationKey}>
                  <Outlet />
                </ContentBoundary>
              </main>
            </div>
          </div>
        </div>
      </div>

      <MobileFloatingDock />
      <MobileMoreSheet />
      <NotificationDrawer />
      <CommandPalette />
      <ShortcutsDialog />
    </div>
  );
}

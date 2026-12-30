import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { createRouter, RouterProvider } from "@tanstack/react-router"
import { AuthGate } from "@/components/auth/auth-gate"
import { AuthProvider } from "@/components/auth/auth-provider"
import { RealtimeProvider } from "@/components/realtime/realtime-provider"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { realtimeHubClient } from "@/lib/realtime"
import { routeTree } from "@/routeTree.gen"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
})

const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultPendingComponent: () => (
    <WorkspaceLoadingView label="Loading view..." labelKey="shell.loadingView" />
  ),
  defaultPendingMs: 120,
  defaultPendingMinMs: 180,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}

function handleAuthCallbackNavigate(returnTo: string) {
  router.history.replace(returnTo)
}

function handleSignedOut() {
  void realtimeHubClient.stop()
  queryClient.clear()
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster>
            <AuthProvider
              onCallbackNavigate={handleAuthCallbackNavigate}
              onSignedOut={handleSignedOut}
            >
              <AuthGate>
                <RealtimeProvider>
                  <RouterProvider router={router} />
                </RealtimeProvider>
              </AuthGate>
            </AuthProvider>
          </Toaster>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}

export default App

import { createRootRoute, Outlet } from "@tanstack/react-router"
import { AppShellContainer } from "@/components/shell/containers/app-shell-container"
import { ShellChromeProvider } from "@/components/shell/shell-chrome-provider"

function RootLayout() {
  return (
    <ShellChromeProvider>
      <AppShellContainer>
        <Outlet />
      </AppShellContainer>
    </ShellChromeProvider>
  )
}

export const Route = createRootRoute({
  component: RootLayout,
})

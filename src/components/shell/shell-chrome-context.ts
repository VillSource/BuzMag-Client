import * as React from "react"

export interface ShellChromeContextValue {
  isSecondaryNavCollapsed: boolean
  setSecondaryNavCollapsed: (collapsed: boolean) => void
  toggleSecondaryNav: () => void
  isCommandOpen: boolean
  setCommandOpen: (open: boolean) => void
  isDesktopNotificationsOpen: boolean
  setDesktopNotificationsOpen: (open: boolean) => void
  isMobileImmersive: boolean
  setMobileImmersive: (immersive: boolean) => void
}

export const ShellChromeContext =
  React.createContext<ShellChromeContextValue | null>(null)

export function useShellChrome(): ShellChromeContextValue {
  const ctx = React.useContext(ShellChromeContext)
  if (!ctx) {
    throw new Error("useShellChrome must be used within a ShellChromeProvider.")
  }
  return ctx
}

/**
 * Allows full-workspace modules (such as an active mobile Chat thread)
 * to temporarily hide the mobile ActionBar and Bottom Dock.
 */
export function useImmersiveMobileShell(active: boolean) {
  const { setMobileImmersive } = useShellChrome()

  React.useEffect(() => {
    setMobileImmersive(active)
    return () => {
      setMobileImmersive(false)
    }
  }, [active, setMobileImmersive])
}

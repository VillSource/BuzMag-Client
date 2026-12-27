import * as React from "react"
import { ShellChromeContext } from "@/components/shell/shell-chrome-context"

export function ShellChromeProvider({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [isSecondaryNavCollapsed, setSecondaryNavCollapsed] =
    React.useState(false)
  const [isCommandOpen, setCommandOpen] = React.useState(false)
  const [isDesktopNotificationsOpen, setDesktopNotificationsOpen] =
    React.useState(false)
  const [isMobileImmersive, setMobileImmersive] = React.useState(false)

  const toggleSecondaryNav = React.useCallback(() => {
    setSecondaryNavCollapsed((prev) => !prev)
  }, [])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey
      if (!mod) {
        return
      }
      if (event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen((prev) => !prev)
      } else if (event.key.toLowerCase() === "b") {
        event.preventDefault()
        setSecondaryNavCollapsed((prev) => !prev)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const value = React.useMemo(
    () => ({
      isSecondaryNavCollapsed,
      setSecondaryNavCollapsed,
      toggleSecondaryNav,
      isCommandOpen,
      setCommandOpen,
      isDesktopNotificationsOpen,
      setDesktopNotificationsOpen,
      isMobileImmersive,
      setMobileImmersive,
    }),
    [
      isSecondaryNavCollapsed,
      toggleSecondaryNav,
      isCommandOpen,
      isDesktopNotificationsOpen,
      isMobileImmersive,
    ]
  )

  return (
    <ShellChromeContext.Provider value={value}>
      {children}
    </ShellChromeContext.Provider>
  )
}

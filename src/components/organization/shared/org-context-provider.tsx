import * as React from "react"
import {
  ORG_LE_STORAGE_KEY,
  OrganizationContext,
  readInitialLegalEntity,
} from "@/lib/organization/org-legal-entity-context"

export function OrganizationContextProvider({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [activeLegalEntityRefId, setState] = React.useState<string>(
    readInitialLegalEntity
  )

  const setActiveLegalEntityRefId = React.useCallback((value: string) => {
    const next = value.length > 0 ? value : "all"
    setState(next)
    try {
      window.sessionStorage.setItem(ORG_LE_STORAGE_KEY, next)
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }, [])

  const contextValue = React.useMemo(
    () => ({ activeLegalEntityRefId, setActiveLegalEntityRefId }),
    [activeLegalEntityRefId, setActiveLegalEntityRefId]
  )

  return (
    <OrganizationContext.Provider value={contextValue}>
      {children}
    </OrganizationContext.Provider>
  )
}

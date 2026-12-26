import type * as React from "react"
import { AuthContext } from "@/lib/auth/auth-context"
import { useOidcSession } from "@/lib/auth/use-oidc-session"

export interface AuthProviderProps {
  children: React.ReactNode
  onCallbackNavigate?: (returnTo: string) => void
  onSignedOut?: () => void
}

export function AuthProvider({
  children,
  onCallbackNavigate,
  onSignedOut,
}: Readonly<AuthProviderProps>) {
  const session = useOidcSession({ onCallbackNavigate, onSignedOut })
  return <AuthContext value={session}>{children}</AuthContext>
}

import * as React from "react"
import type { User } from "oidc-client-ts"
import type { UserProfile } from "@/adapters/types"

export type AuthStatus = "loading" | "redirecting" | "authenticated" | "error"

export interface SignInOptions {
  returnTo?: string
  prompt?: "login" | "select_account" | "consent"
}

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  userProfile: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  accessToken: string | null
  signIn: (options?: SignInOptions) => Promise<void>
  signOut: () => Promise<void>
  refreshToken: () => Promise<User | null>
}

export const AuthContext = React.createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return ctx
}

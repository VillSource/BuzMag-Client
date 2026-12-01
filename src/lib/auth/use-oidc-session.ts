import * as React from "react"
import type { User } from "oidc-client-ts"
import type {
  AuthContextValue,
  AuthStatus,
  SignInOptions,
} from "@/lib/auth/auth-context"
import {
  clearAutoRedirectAttempts,
  formatAuthError,
  getCurrentReturnTo,
  mapOidcUserToProfile,
} from "@/lib/auth/oidc-helpers"
import { subscribeOidcSessionEvents } from "@/lib/auth/oidc-session-events"
import {
  bootstrapOidcSession,
  performOidcSignOut,
  runSilentRefreshOnce,
  startSignInRedirectOnce,
} from "@/lib/auth/oidc-session-runner"

export interface UseOidcSessionOptions {
  onCallbackNavigate?: (returnTo: string) => void
  onSignedOut?: () => void
}

interface SessionState {
  status: AuthStatus
  user: User | null
  error: string | null
}

const INITIAL_STATE: SessionState = {
  status: "loading",
  user: null,
  error: null,
}

function buildAuthContextValue(
  state: SessionState,
  actions: Pick<AuthContextValue, "signIn" | "signOut" | "refreshToken">
): AuthContextValue {
  const userProfile = state.user ? mapOidcUserToProfile(state.user) : null
  return {
    status: state.status,
    user: state.user,
    userProfile,
    isAuthenticated:
      state.status === "authenticated" &&
      Boolean(state.user && !state.user.expired),
    isLoading: state.status === "loading" || state.status === "redirecting",
    error: state.error,
    accessToken: state.user?.access_token ?? null,
    ...actions,
  }
}

export function useOidcSession({
  onCallbackNavigate,
  onSignedOut,
}: UseOidcSessionOptions): AuthContextValue {
  const [state, setState] = React.useState<SessionState>(INITIAL_STATE)

  const setAuthenticated = React.useCallback((nextUser: User) => {
    clearAutoRedirectAttempts()
    setState({ status: "authenticated", user: nextUser, error: null })
  }, [])

  const performSignIn = React.useCallback(
    async (options?: SignInOptions & { automatic?: boolean }) => {
      setState((prev) => ({ ...prev, status: "redirecting", error: null }))
      try {
        await startSignInRedirectOnce(options)
      } catch (err: unknown) {
        setState((prev) => ({
          ...prev,
          status: "error",
          error: formatAuthError(err),
        }))
      }
    },
    []
  )

  const signIn = React.useCallback(
    (options?: SignInOptions) => performSignIn({ ...options, automatic: false }),
    [performSignIn]
  )

  const refreshToken = React.useCallback(async (): Promise<User | null> => {
    const refreshed = await runSilentRefreshOnce()
    if (refreshed) {
      setAuthenticated(refreshed)
    }
    return refreshed
  }, [setAuthenticated])

  const signOut = React.useCallback(async () => {
    onSignedOut?.()
    setState({ status: "redirecting", user: null, error: null })
    try {
      await performOidcSignOut()
    } catch (err: unknown) {
      setState({
        status: "error",
        user: null,
        error: formatAuthError(err),
      })
    }
  }, [onSignedOut])

  React.useEffect(() => {
    let cancelled = false
    void bootstrapOidcSession(onCallbackNavigate).then((outcome) => {
      if (cancelled || outcome.kind === "silent_iframe") {
        return
      }
      if (outcome.kind === "authenticated" && outcome.user) {
        setAuthenticated(outcome.user)
        return
      }
      if (outcome.kind === "error") {
        setState({
          status: "error",
          user: null,
          error: outcome.error ?? formatAuthError(null),
        })
        return
      }
      void performSignIn({ returnTo: getCurrentReturnTo(), automatic: true })
    })
    return () => {
      cancelled = true
    }
  }, [onCallbackNavigate, performSignIn, setAuthenticated])

  React.useEffect(
    () =>
      subscribeOidcSessionEvents({
        onUserLoaded: setAuthenticated,
        onUserUnloaded: () => setState((prev) => ({ ...prev, user: null })),
        onRequireSignIn: () =>
          void performSignIn({
            returnTo: getCurrentReturnTo(),
            automatic: true,
          }),
        onRemoteSignOut: () =>
          void performSignIn({
            returnTo: getCurrentReturnTo(),
            prompt: "login",
            automatic: true,
          }),
      }),
    [performSignIn, setAuthenticated]
  )

  return React.useMemo(
    () => buildAuthContextValue(state, { signIn, signOut, refreshToken }),
    [refreshToken, signIn, signOut, state]
  )
}

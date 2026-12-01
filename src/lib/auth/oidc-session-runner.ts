import type { User } from "oidc-client-ts"
import type { SignInOptions } from "@/lib/auth/auth-context"
import { oidcConfig, userManager } from "@/lib/auth/oidc-config"
import {
  clearAutoRedirectAttempts,
  extractReturnToFromUser,
  formatAuthError,
  getAuthCallbackError,
  getCurrentReturnTo,
  hasAuthCallbackParams,
  recordAutoRedirectAttempt,
  sanitizeReturnTo,
  savePendingReturnTo,
} from "@/lib/auth/oidc-helpers"

export interface CallbackResult {
  user: User
  returnTo: string
}

export interface BootstrapSessionOutcome {
  kind: "silent_iframe" | "authenticated" | "redirect" | "error"
  user?: User
  error?: string
}

const LOOP_ERROR_MESSAGE =
  "Sign-in redirect loop detected. Please verify the OIDC client redirect URI and cookies, then try signing in again."

let cachedCallbackSearch: string | null = null
let cachedCallbackPromise: Promise<CallbackResult> | null = null
let pendingRedirectPromise: Promise<void> | null = null
let pendingRefreshPromise: Promise<User | null> | null = null
let didApplyCallbackUrl = false

export function completeRedirectCallbackOnce(
  search: string
): Promise<CallbackResult> {
  if (cachedCallbackPromise && cachedCallbackSearch === search) {
    return cachedCallbackPromise
  }
  cachedCallbackSearch = search
  didApplyCallbackUrl = false
  cachedCallbackPromise = userManager.signinRedirectCallback().then((user) => ({
    user,
    returnTo: extractReturnToFromUser(user),
  }))
  return cachedCallbackPromise
}

export function startSignInRedirectOnce(
  options?: SignInOptions & { automatic?: boolean }
): Promise<void> {
  if (options?.automatic) {
    if (!recordAutoRedirectAttempt()) {
      return Promise.reject(new Error(LOOP_ERROR_MESSAGE))
    }
  } else {
    clearAutoRedirectAttempts()
  }

  if (!pendingRedirectPromise) {
    const returnTo = sanitizeReturnTo(options?.returnTo ?? getCurrentReturnTo())
    savePendingReturnTo(returnTo)
    pendingRedirectPromise = userManager
      .signinRedirect({
        state: { returnTo },
        prompt: options?.prompt,
      })
      .finally(() => {
        pendingRedirectPromise = null
      })
  }
  return pendingRedirectPromise
}

export function runSilentRefreshOnce(): Promise<User | null> {
  if (!pendingRefreshPromise) {
    pendingRefreshPromise = userManager
      .signinSilent()
      .catch(() => null)
      .finally(() => {
        pendingRefreshPromise = null
      })
  }
  return pendingRefreshPromise
}

export function isTokenNearExpiry(user: User): boolean {
  return (
    Boolean(user.expired) ||
    (user.expires_in !== undefined &&
      user.expires_in <= oidcConfig.expiringNotificationSeconds)
  )
}

export function applyReturnUrl(
  returnTo: string,
  onCallbackNavigate?: (path: string) => void
): void {
  if (onCallbackNavigate) {
    onCallbackNavigate(returnTo)
    return
  }
  window.history.replaceState({}, document.title, returnTo)
}

function isSilentIframeCallback(): boolean {
  return (
    window.self !== window.top && hasAuthCallbackParams(window.location.search)
  )
}

async function resolveStoredSession(): Promise<User | null> {
  const existing = await userManager.getUser()
  if (!existing) {
    return null
  }
  if (!existing.expired) {
    if (isTokenNearExpiry(existing) && existing.refresh_token) {
      void runSilentRefreshOnce()
    }
    return existing
  }
  if (existing.refresh_token) {
    const refreshed = await runSilentRefreshOnce()
    if (refreshed && !refreshed.expired) {
      return refreshed
    }
  }
  await userManager.removeUser()
  return null
}

async function handleAuthCallback(
  search: string,
  onCallbackNavigate?: (path: string) => void
): Promise<BootstrapSessionOutcome> {
  const callbackError = getAuthCallbackError(search)
  if (callbackError) {
    applyReturnUrl(getCurrentReturnTo(), onCallbackNavigate)
    return { kind: "error", error: callbackError }
  }
  const result = await completeRedirectCallbackOnce(search)
  if (!didApplyCallbackUrl) {
    didApplyCallbackUrl = true
    applyReturnUrl(result.returnTo, onCallbackNavigate)
  }
  clearAutoRedirectAttempts()
  return { kind: "authenticated", user: result.user }
}

export async function bootstrapOidcSession(
  onCallbackNavigate?: (path: string) => void
): Promise<BootstrapSessionOutcome> {
  if (isSilentIframeCallback()) {
    await userManager.signinSilentCallback().catch(() => undefined)
    return { kind: "silent_iframe" }
  }

  const search = window.location.search
  try {
    if (hasAuthCallbackParams(search)) {
      return await handleAuthCallback(search, onCallbackNavigate)
    }
    const activeUser = await resolveStoredSession()
    if (activeUser) {
      clearAutoRedirectAttempts()
      return { kind: "authenticated", user: activeUser }
    }
    return { kind: "redirect" }
  } catch (err: unknown) {
    cachedCallbackPromise = null
    cachedCallbackSearch = null
    applyReturnUrl(getCurrentReturnTo(), onCallbackNavigate)
    return { kind: "error", error: formatAuthError(err) }
  }
}

async function hasEndSessionEndpoint(): Promise<boolean> {
  try {
    const endpoint = await userManager.metadataService.getEndSessionEndpoint()
    return Boolean(endpoint)
  } catch {
    return false
  }
}

export async function performOidcSignOut(): Promise<void> {
  clearAutoRedirectAttempts()
  if (await hasEndSessionEndpoint()) {
    await userManager.signoutRedirect()
    return
  }
  await userManager.removeUser()
  await userManager.clearStaleState()
  await startSignInRedirectOnce({
    returnTo: "/",
    prompt: "login",
    automatic: false,
  })
}

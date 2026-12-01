import type { User } from "oidc-client-ts"
import { userManager } from "@/lib/auth/oidc-config"
import {
  isTokenNearExpiry,
  runSilentRefreshOnce,
} from "@/lib/auth/oidc-session-runner"

export interface SessionEventHandlers {
  onUserLoaded: (user: User) => void
  onUserUnloaded: () => void
  onRequireSignIn: () => void
  onRemoteSignOut: () => void
}

function handleDocumentVisibilityChange(): void {
  if (document.visibilityState !== "visible") {
    return
  }
  void (async () => {
    const current = await userManager.getUser()
    if (current && isTokenNearExpiry(current) && current.refresh_token) {
      await runSilentRefreshOnce()
    }
  })()
}

export function subscribeOidcSessionEvents(
  handlers: SessionEventHandlers
): () => void {
  const handleExpired = () => {
    void (async () => {
      const refreshed = await runSilentRefreshOnce()
      if (refreshed && !refreshed.expired) {
        return
      }
      await userManager.removeUser()
      handlers.onRequireSignIn()
    })()
  }

  const handleRenewError = () => {
    void (async () => {
      const current = await userManager.getUser()
      if (!current || current.expired) {
        handlers.onRequireSignIn()
      }
    })()
  }

  const handleStorage = (event: StorageEvent) => {
    if (!event.key?.startsWith("oidc.user:")) {
      return
    }
    void (async () => {
      const synced = await userManager.getUser()
      if (synced && !synced.expired) {
        handlers.onUserLoaded(synced)
        return
      }
      handlers.onRemoteSignOut()
    })()
  }

  const unsubLoaded = userManager.events.addUserLoaded(handlers.onUserLoaded)
  const unsubUnloaded = userManager.events.addUserUnloaded(
    handlers.onUserUnloaded
  )
  const unsubExpired = userManager.events.addAccessTokenExpired(handleExpired)
  const unsubRenewError =
    userManager.events.addSilentRenewError(handleRenewError)
  document.addEventListener("visibilitychange", handleDocumentVisibilityChange)
  window.addEventListener("storage", handleStorage)

  return () => {
    unsubLoaded()
    unsubUnloaded()
    unsubExpired()
    unsubRenewError()
    document.removeEventListener(
      "visibilitychange",
      handleDocumentVisibilityChange
    )
    window.removeEventListener("storage", handleStorage)
  }
}

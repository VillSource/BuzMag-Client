import * as React from "react"

export function usePendingConversationSwitch(
  conversationId: string | undefined
) {
  const [pending, setPending] = React.useState<{
    targetId: string
    fromId: string | undefined
  } | null>(null)

  const isSwitchingConversation = Boolean(
    pending &&
      pending.fromId === conversationId &&
      pending.targetId !== conversationId
  )
  const pendingConversationId = isSwitchingConversation
    ? (pending?.targetId ?? null)
    : null
  const effectiveConversationId = pendingConversationId ?? conversationId

  const startSwitch = React.useCallback(
    (nextId: string) => {
      setPending(
        nextId === conversationId
          ? null
          : { targetId: nextId, fromId: conversationId }
      )
    },
    [conversationId]
  )

  const clearSwitch = React.useCallback(() => setPending(null), [])

  return {
    pendingConversationId,
    effectiveConversationId,
    isSwitchingConversation,
    startSwitch,
    clearSwitch,
  }
}

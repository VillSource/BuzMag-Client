import * as React from "react"
import {
  formatMessageDateGroup,
  isConsecutiveSameAuthor,
} from "@/lib/chat/chat-formatters"
import type {
  NormalizedChannelMember,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

const MAX_AUTO_HISTORY_FETCHES = 25
const IN_CHAT_HIGHLIGHT_MS = 2_400
const JUMP_NOT_FOUND_CLEAR_MS = 1_200
const JUMP_SAFETY_TIMEOUT_MS = 30_000

export function buildSeenCountMap(
  members: NormalizedChannelMember[],
  currentUserId: string
): Map<string, number> {
  const map = new Map<string, number>()
  for (const member of members) {
    if (member.userId !== currentUserId && member.lastReadMessageId) {
      map.set(
        member.lastReadMessageId,
        (map.get(member.lastReadMessageId) ?? 0) + 1
      )
    }
  }
  return map
}

function resolveJumpClearDelayMs(options: {
  isLoaded: boolean
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  isLoadingMessages: boolean
}): number {
  if (options.isLoaded) {
    return IN_CHAT_HIGHLIGHT_MS
  }
  if (
    !options.hasMoreMessages &&
    !options.isLoadingOlder &&
    !options.isLoadingMessages
  ) {
    return JUMP_NOT_FOUND_CLEAR_MS
  }
  return JUMP_SAFETY_TIMEOUT_MS
}

export function useJumpToMessageState(options: {
  urlMessageId: string | undefined
  messagesById: Map<string, NormalizedChatMessage>
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  isLoadingMessages: boolean
}) {
  const {
    urlMessageId,
    messagesById,
    hasMoreMessages,
    isLoadingOlder,
    isLoadingMessages,
  } = options
  const [jumpTarget, setJumpTarget] = React.useState<{
    messageId: string
    nonce: number
  } | null>(null)

  const isJumpTargetLoaded = Boolean(
    jumpTarget && messagesById.has(jumpTarget.messageId)
  )

  React.useEffect(() => {
    if (!jumpTarget) {
      return
    }
    const delayMs = resolveJumpClearDelayMs({
      isLoaded: isJumpTargetLoaded,
      hasMoreMessages,
      isLoadingOlder,
      isLoadingMessages,
    })
    const timer = window.setTimeout(() => {
      setJumpTarget(null)
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
    }
  }, [
    hasMoreMessages,
    isJumpTargetLoaded,
    isLoadingMessages,
    isLoadingOlder,
    jumpTarget,
  ])

  const jumpToMessage = React.useCallback((messageId: string) => {
    setJumpTarget((prev) => ({ messageId, nonce: (prev?.nonce ?? 0) + 1 }))
  }, [])

  return {
    activeTargetId: jumpTarget?.messageId ?? urlMessageId,
    targetNonce: jumpTarget?.nonce ?? 0,
    jumpToMessage,
  }
}

export type GroupedThreadEntry =
  | { kind: "marker"; id: string; label: string }
  | {
      kind: "message"
      id: string
      message: NormalizedChatMessage
      isGrouped: boolean
    }

export function groupMessagesByDateAndBurst(
  messages: NormalizedChatMessage[]
): GroupedThreadEntry[] {
  const entries: GroupedThreadEntry[] = []
  let lastGroup: string | null = null
  let prevMsg: NormalizedChatMessage | null = null

  for (const msg of messages) {
    const group = formatMessageDateGroup(msg.createdAtUtc)
    if (group !== lastGroup) {
      entries.push({
        kind: "marker",
        id: `marker-${group}-${msg.id}`,
        label: group,
      })
      lastGroup = group
      prevMsg = null
    }
    entries.push({
      kind: "message",
      id: msg.id,
      message: msg,
      isGrouped: isConsecutiveSameAuthor(prevMsg, msg),
    })
    prevMsg = msg
  }
  return entries
}

export function useAutoLoadOlderForTarget(options: {
  targetMessageId: string | undefined
  isTargetPresent: boolean
  hasMoreMessages: boolean
  isLoadingOlder: boolean
  isLoadingMessages: boolean
  onLoadOlder: (targetMessageId?: string) => void
}) {
  const {
    targetMessageId,
    isTargetPresent,
    hasMoreMessages,
    isLoadingOlder,
    isLoadingMessages,
    onLoadOlder,
  } = options
  const attemptsRef = React.useRef<{ id: string; count: number }>({
    id: "",
    count: 0,
  })

  React.useEffect(() => {
    if (
      !targetMessageId ||
      isTargetPresent ||
      isLoadingMessages ||
      isLoadingOlder ||
      !hasMoreMessages
    ) {
      return
    }
    if (attemptsRef.current.id !== targetMessageId) {
      attemptsRef.current = { id: targetMessageId, count: 0 }
    }
    if (attemptsRef.current.count >= MAX_AUTO_HISTORY_FETCHES) {
      return
    }
    attemptsRef.current.count += 1
    onLoadOlder(targetMessageId)
  }, [
    hasMoreMessages,
    isLoadingMessages,
    isLoadingOlder,
    isTargetPresent,
    onLoadOlder,
    targetMessageId,
  ])
}

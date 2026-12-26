import * as React from "react"
import {
  type ActiveMentionQuery,
  applyMentionReplacement,
  detectActiveMentionQuery,
  filterMentionableUsers,
  insertMentionAtCaret,
} from "@/lib/chat/chat-mentions"
import type { ChatUserSummary } from "@/lib/chat/chat-types"

const MAX_MENTION_SUGGESTIONS = 20

export interface UseChatMentionAutocompleteOptions {
  draft: string
  setDraft: React.Dispatch<React.SetStateAction<string>>
  disabled: boolean
  mentionableUsers: ChatUserSummary[]
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
}

function focusTextareaAtCaret(
  ref: React.RefObject<HTMLTextAreaElement | null>,
  caret: number
) {
  window.requestAnimationFrame(() => {
    const el = ref.current
    if (!el) {
      return
    }
    el.focus()
    el.setSelectionRange(caret, caret)
  })
}

function isCommitMentionKey(
  event: React.KeyboardEvent<HTMLTextAreaElement>
): boolean {
  return event.key === "Tab" || (event.key === "Enter" && !event.shiftKey)
}

function resolveArrowDelta(key: string): number {
  if (key === "ArrowDown") {
    return 1
  }
  return key === "ArrowUp" ? -1 : 0
}

function dispatchMentionKeyDown(options: {
  event: React.KeyboardEvent<HTMLTextAreaElement>
  isMenuOpen: boolean
  activeKey: string | null
  filteredUsers: ChatUserSummary[]
  selectedIndex: number
  onDismiss: (key: string | null) => void
  onMove: (delta: number) => void
  onSelect: (user: ChatUserSummary) => void
}): boolean {
  const { event, isMenuOpen, activeKey, filteredUsers, selectedIndex } = options
  if (!isMenuOpen || event.nativeEvent.isComposing || event.key === "Process") {
    return false
  }
  if (event.key === "Escape") {
    event.preventDefault()
    options.onDismiss(activeKey)
    return true
  }
  if (filteredUsers.length === 0) {
    return false
  }
  const arrowDelta = resolveArrowDelta(event.key)
  if (arrowDelta !== 0) {
    event.preventDefault()
    options.onMove(arrowDelta)
    return true
  }
  if (isCommitMentionKey(event)) {
    event.preventDefault()
    const target = filteredUsers[selectedIndex]
    if (target) {
      options.onSelect(target)
    }
    return true
  }
  return false
}

function computeMentionInsertion(options: {
  activeMention: ActiveMentionQuery | null
  draft: string
  caretFallback: number
  user: ChatUserSummary
}) {
  const { activeMention, draft, caretFallback, user } = options
  if (activeMention) {
    return applyMentionReplacement({
      text: draft,
      startIndex: activeMention.startIndex,
      endIndex: activeMention.endIndex,
      user,
    })
  }
  return insertMentionAtCaret(draft, caretFallback, user)
}

export function useChatMentionAutocomplete(
  options: UseChatMentionAutocompleteOptions
) {
  const { draft, setDraft, disabled, mentionableUsers, textareaRef } = options
  const [caretIndex, setCaretIndex] = React.useState(0)
  const [selectedIndex, setSelectedIndex] = React.useState(0)
  const [dismissedKey, setDismissedKey] = React.useState<string | null>(null)

  const activeMention = React.useMemo(
    () => (disabled ? null : detectActiveMentionQuery(draft, caretIndex)),
    [caretIndex, disabled, draft]
  )
  const activeKey = activeMention
    ? `${activeMention.startIndex}:${activeMention.query}`
    : null

  const filteredUsers = React.useMemo(
    () =>
      activeMention
        ? filterMentionableUsers(mentionableUsers, activeMention.query).slice(
            0,
            MAX_MENTION_SUGGESTIONS
          )
        : [],
    [activeMention, mentionableUsers]
  )

  const isMenuOpen = Boolean(
    activeMention && mentionableUsers.length > 0 && dismissedKey !== activeKey
  )
  const safeSelectedIndex =
    filteredUsers.length > 0 ? selectedIndex % filteredUsers.length : 0

  const syncCaret = React.useCallback(
    (nextCaret: number | null, textChanged = false) => {
      const resolved = nextCaret ?? 0
      if (textChanged) {
        setCaretIndex(resolved)
        setSelectedIndex(0)
        setDismissedKey(null)
        return
      }
      setCaretIndex((prev) => {
        if (prev !== resolved) {
          setSelectedIndex(0)
          setDismissedKey(null)
        }
        return resolved
      })
    },
    []
  )

  const applySelection = React.useCallback(
    (user: ChatUserSummary) => {
      const result = computeMentionInsertion({
        activeMention,
        draft,
        caretFallback: textareaRef.current?.selectionStart ?? draft.length,
        user,
      })
      setDraft(result.nextText)
      setCaretIndex(result.nextCaret)
      setSelectedIndex(0)
      setDismissedKey(null)
      focusTextareaAtCaret(textareaRef, result.nextCaret)
    },
    [activeMention, draft, setDraft, textareaRef]
  )

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>): boolean =>
      dispatchMentionKeyDown({
        event,
        isMenuOpen,
        activeKey,
        filteredUsers,
        selectedIndex: safeSelectedIndex,
        onDismiss: setDismissedKey,
        onMove: (delta) =>
          setSelectedIndex(
            (prev) => (prev + delta + filteredUsers.length) % filteredUsers.length
          ),
        onSelect: applySelection,
      }),
    [activeKey, applySelection, filteredUsers, isMenuOpen, safeSelectedIndex]
  )

  return {
    isMenuOpen,
    query: activeMention?.query ?? "",
    filteredUsers,
    selectedIndex: safeSelectedIndex,
    setSelectedIndex,
    syncCaret,
    selectUser: applySelection,
    handleKeyDown,
  }
}

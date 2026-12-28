// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import type * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ChatUserSummary } from "@/lib/chat/chat-types"
import { useChatMentionAutocomplete } from "@/hooks/use-chat-mention-autocomplete"

const users: ChatUserSummary[] = [
  {
    id: "u1",
    name: "Ada Lovelace",
    userName: "ada",
    email: "ada@example.com",
    initials: "AL",
    avatarUrl: null,
    online: true,
  },
  {
    id: "u2",
    name: "Alan Turing",
    userName: "alan",
    email: "alan@example.com",
    initials: "AT",
    avatarUrl: null,
    online: true,
  },
]

function makeKeyEvent(
  key: string,
  overrides: Partial<{ shiftKey: boolean; isComposing: boolean }> = {}
) {
  const preventDefault = vi.fn()
  return {
    event: {
      key,
      shiftKey: overrides.shiftKey ?? false,
      nativeEvent: { isComposing: overrides.isComposing ?? false },
      preventDefault,
    } as unknown as React.KeyboardEvent<HTMLTextAreaElement>,
    preventDefault,
  }
}

describe("useChatMentionAutocomplete", () => {
  afterEach(() => {
    cleanup()
  })

  it("opens menu for active @query, navigates with arrows, and commits selection on Enter", () => {
    let draft = "Hello @a"
    const setDraft = vi.fn((next: React.SetStateAction<string>) => {
      draft = typeof next === "function" ? next(draft) : next
    })
    const textarea = document.createElement("textarea")
    textarea.focus = vi.fn()
    textarea.setSelectionRange = vi.fn()
    const textareaRef = { current: textarea }

    const { result, rerender } = renderHook(
      ({ text }: { text: string }) =>
        useChatMentionAutocomplete({
          draft: text,
          setDraft,
          disabled: false,
          mentionableUsers: users,
          textareaRef,
        }),
      { initialProps: { text: draft } }
    )

    act(() => {
      result.current.syncCaret(draft.length, true)
    })
    expect(result.current.isMenuOpen).toBe(true)
    expect(result.current.filteredUsers).toHaveLength(2)
    expect(result.current.selectedIndex).toBe(0)

    const down = makeKeyEvent("ArrowDown")
    act(() => {
      expect(result.current.handleKeyDown(down.event)).toBe(true)
    })
    expect(down.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.selectedIndex).toBe(1)

    const enter = makeKeyEvent("Enter")
    act(() => {
      expect(result.current.handleKeyDown(enter.event)).toBe(true)
    })
    expect(enter.preventDefault).toHaveBeenCalledTimes(1)
    expect(setDraft).toHaveBeenCalled()
    expect(draft).toBe("Hello @alan ")

    rerender({ text: draft })
    expect(result.current.isMenuOpen).toBe(false)
  })

  it("dismisses on Escape, ignores IME composition keys, and stays closed when disabled", () => {
    const textareaRef = { current: null }
    const { result } = renderHook(() =>
      useChatMentionAutocomplete({
        draft: "@a",
        setDraft: vi.fn(),
        disabled: false,
        mentionableUsers: users,
        textareaRef,
      })
    )

    act(() => {
      result.current.syncCaret(2, true)
    })
    expect(result.current.isMenuOpen).toBe(true)

    const composing = makeKeyEvent("Enter", { isComposing: true })
    expect(result.current.handleKeyDown(composing.event)).toBe(false)

    const esc = makeKeyEvent("Escape")
    act(() => {
      expect(result.current.handleKeyDown(esc.event)).toBe(true)
    })
    expect(esc.preventDefault).toHaveBeenCalledTimes(1)
    expect(result.current.isMenuOpen).toBe(false)

    const disabled = renderHook(() =>
      useChatMentionAutocomplete({
        draft: "@a",
        setDraft: vi.fn(),
        disabled: true,
        mentionableUsers: users,
        textareaRef,
      })
    )
    expect(disabled.result.current.isMenuOpen).toBe(false)
  })
})

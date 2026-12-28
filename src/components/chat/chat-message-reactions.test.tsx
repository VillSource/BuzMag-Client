// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  MessageReactionPills,
  StandaloneReactionPills,
} from "@/components/chat/chat-message-reactions"

describe("chat-message-reactions", () => {
  afterEach(cleanup)

  it("renders MessageReactionPills with aria-pressed and toggles reaction", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()

    const { rerender, container } = render(
      <MessageReactionPills
        messageId="m1"
        isMe={false}
        reactions={[]}
        onToggleReaction={onToggle}
      />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <MessageReactionPills
        messageId="m1"
        isMe
        reactions={[
          { emoji: "👍", count: 3, reactedByMe: true },
          { emoji: "❤️", count: 1, reactedByMe: false },
        ]}
        onToggleReaction={onToggle}
      />
    )

    const thumbs = screen.getByRole("button", { name: "👍 reaction, 3" })
    expect(thumbs).toHaveAttribute("aria-pressed", "true")
    await user.click(thumbs)
    expect(onToggle).toHaveBeenCalledWith("m1", "👍", true)

    const heart = screen.getByRole("button", { name: "❤️ reaction, 1" })
    expect(heart).toHaveAttribute("aria-pressed", "false")
    await user.click(heart)
    expect(onToggle).toHaveBeenCalledWith("m1", "❤️", false)
  })

  it("renders StandaloneReactionPills only when hasBody is false and reactions exist", async () => {
    const user = userEvent.setup()
    const onToggle = vi.fn()

    const { rerender, container } = render(
      <StandaloneReactionPills
        hasBody
        messageId="m2"
        reactions={[{ emoji: "😂", count: 1, reactedByMe: false }]}
        onToggleReaction={onToggle}
      />
    )
    expect(container).toBeEmptyDOMElement()

    rerender(
      <StandaloneReactionPills
        hasBody={false}
        messageId="m2"
        reactions={[{ emoji: "😂", count: 2, reactedByMe: true }]}
        onToggleReaction={onToggle}
      />
    )

    await user.click(screen.getByRole("button", { name: "😂 reaction, 2" }))
    expect(onToggle).toHaveBeenCalledWith("m2", "😂", true)
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CopyValueButton, ValueDisplay } from "./instance-data-primitives"

afterEach(() => {
  cleanup()
})

describe("CopyValueButton", () => {
  it("copies formatted text to clipboard on click", async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    })

    render(<CopyValueButton value={{ a: 1 }} title="Copy JSON" />)
    await user.click(screen.getByTitle("Copy JSON"))
    expect(writeText).toHaveBeenCalledWith(JSON.stringify({ a: 1 }, null, 2))
  })
})

describe("ValueDisplay", () => {
  it("renders null for null/undefined, primitives as text, and objects as JSON", () => {
    const { rerender } = render(<ValueDisplay value={null} />)
    expect(screen.getByText("null")).toBeInTheDocument()

    rerender(<ValueDisplay value="hello" />)
    expect(screen.getByText("hello")).toBeInTheDocument()

    rerender(<ValueDisplay value={false} />)
    expect(screen.getByText("false")).toBeInTheDocument()

    rerender(<ValueDisplay value={{ key: "val" }} />)
    expect(screen.getByText(/"key": "val"/)).toBeInTheDocument()
  })
})

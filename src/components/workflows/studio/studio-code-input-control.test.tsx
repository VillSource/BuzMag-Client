// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CodeInputControl } from "./studio-code-input-control"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/shared/monaco-editor", () => ({
  default: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea data-testid="mock-monaco" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}))

afterEach(() => {
  cleanup()
})

describe("CodeInputControl", () => {
  it("formats valid JSON and leaves invalid JSON untouched", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <CodeInputControl value='{"a":1}' language="json" onChange={onChange} />
    )

    await user.click(screen.getByRole("button", { name: "Format" }))
    expect(onChange).toHaveBeenCalledWith('{\n  "a": 1\n}')

    onChange.mockClear()
    rerender(<CodeInputControl value="{bad" language="json" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: "Format" }))
    expect(onChange).toHaveBeenCalledWith("{bad")
  })

  it("opens expanded modal when expand button is clicked", async () => {
    const user = userEvent.setup()
    render(
      <CodeInputControl value="return 1;" language="javascript" label="Script" onChange={vi.fn()} />
    )
    expect(screen.queryByRole("button", { name: "Format" })).not.toBeInTheDocument()
    await user.click(screen.getByTitle("Expand javascript editor"))
    expect(await screen.findByText("Script — JAVASCRIPT")).toBeInTheDocument()
  })
})

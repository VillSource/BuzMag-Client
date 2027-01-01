// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { DefinitionsMobileList } from "./definitions-mobile-list"

afterEach(() => {
  cleanup()
})

describe("DefinitionsMobileList", () => {
  it("renders cards and handles preview, run, and studio actions", async () => {
    const user = userEvent.setup()
    const onPreviewRow = vi.fn()
    const onOpenStudio = vi.fn()
    const onRunTest = vi.fn()
    const item = {
      id: "id-1",
      definitionId: "def-1",
      name: "Leave Request",
      description: "Employee leave flow",
      version: 2,
      isPublished: true,
    }

    render(
      <DefinitionsMobileList
        items={[item]}
        onPreviewRow={onPreviewRow}
        onOpenStudio={onOpenStudio}
        onClone={vi.fn()}
        onRunTest={onRunTest}
      />
    )

    await user.click(screen.getByText("Leave Request"))
    await user.click(screen.getByRole("button", { name: "Run" }))
    await user.click(screen.getByRole("button", { name: "Studio" }))

    expect(onPreviewRow).toHaveBeenCalledWith(item)
    expect(onRunTest).toHaveBeenCalledWith(item)
    expect(onOpenStudio).toHaveBeenCalledWith("def-1")
  })
})

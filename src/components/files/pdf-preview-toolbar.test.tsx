// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PdfPreviewToolbar } from "./pdf-preview-toolbar"

afterEach(() => {
  cleanup()
})

describe("PdfPreviewToolbar", () => {
  it("disables Previous at page 1 and Next at last page", () => {
    const { rerender } = render(
      <PdfPreviewToolbar
        currentPage={1}
        numPages={5}
        scale={1}
        onJumpToPage={vi.fn()}
        onScaleChange={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled()

    rerender(
      <PdfPreviewToolbar
        currentPage={5}
        numPages={5}
        scale={1}
        onJumpToPage={vi.fn()}
        onScaleChange={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled()
  })

  it("navigates pages with prev/next buttons", async () => {
    const user = userEvent.setup()
    const onJumpToPage = vi.fn()

    render(
      <PdfPreviewToolbar
        currentPage={3}
        numPages={5}
        scale={1}
        onJumpToPage={onJumpToPage}
        onScaleChange={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Previous page" }))
    await user.click(screen.getByRole("button", { name: "Next page" }))

    expect(onJumpToPage).toHaveBeenNthCalledWith(1, 2)
    expect(onJumpToPage).toHaveBeenNthCalledWith(2, 4)
  })

  it("clamps page jump input, strips non-digits, and supports Escape cancel", async () => {
    const user = userEvent.setup()
    const onJumpToPage = vi.fn()

    render(
      <PdfPreviewToolbar
        currentPage={2}
        numPages={5}
        scale={1}
        onJumpToPage={onJumpToPage}
        onScaleChange={vi.fn()}
      />
    )

    const input = screen.getByLabelText("Jump to page")
    await user.click(input)
    await user.clear(input)
    await user.type(input, "99a{Enter}")
    expect(onJumpToPage).toHaveBeenCalledWith(5)

    onJumpToPage.mockClear()
    await user.click(input)
    await user.clear(input)
    await user.type(input, "4{Escape}")
    expect(onJumpToPage).not.toHaveBeenCalled()
    expect(input).toHaveValue("2")
  })

  it("handles zoom step buttons, reset zoom, and min/max bounds", async () => {
    const user = userEvent.setup()
    const onScaleChange = vi.fn()

    const { rerender } = render(
      <PdfPreviewToolbar
        currentPage={1}
        numPages={3}
        scale={1}
        onJumpToPage={vi.fn()}
        onScaleChange={onScaleChange}
      />
    )

    await user.click(screen.getByRole("button", { name: "Zoom in" }))
    await user.click(screen.getByRole("button", { name: "Zoom out" }))
    await user.click(screen.getByRole("button", { name: "Reset zoom" }))

    expect(onScaleChange).toHaveBeenNthCalledWith(1, 1.25)
    expect(onScaleChange).toHaveBeenNthCalledWith(2, 0.75)
    expect(onScaleChange).toHaveBeenNthCalledWith(3, 1)

    rerender(
      <PdfPreviewToolbar
        currentPage={1}
        numPages={3}
        scale={0.5}
        onJumpToPage={vi.fn()}
        onScaleChange={onScaleChange}
      />
    )
    expect(screen.getByRole("button", { name: "Zoom out" })).toBeDisabled()

    rerender(
      <PdfPreviewToolbar
        currentPage={1}
        numPages={3}
        scale={3}
        onJumpToPage={vi.fn()}
        onScaleChange={onScaleChange}
      />
    )
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeDisabled()
  })
})

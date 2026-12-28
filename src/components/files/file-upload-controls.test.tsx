// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UploadDropzone, UploadVisibilitySwitch } from "./file-upload-controls"

afterEach(() => {
  cleanup()
})

describe("UploadVisibilitySwitch", () => {
  it("toggles between Private and Public", async () => {
    const user = userEvent.setup()
    const onVisibilityChange = vi.fn()

    const { rerender } = render(
      <UploadVisibilitySwitch
        visibility="Private"
        disabled={false}
        onVisibilityChange={onVisibilityChange}
      />
    )

    expect(screen.getByText("Private file")).toBeInTheDocument()
    await user.click(screen.getByRole("switch"))
    expect(onVisibilityChange).toHaveBeenCalledWith("Public")

    rerender(
      <UploadVisibilitySwitch
        visibility="Public"
        disabled={false}
        onVisibilityChange={onVisibilityChange}
      />
    )
    expect(screen.getByText("Public file")).toBeInTheDocument()
    await user.click(screen.getByRole("switch"))
    expect(onVisibilityChange).toHaveBeenCalledWith("Private")
  })

  it("disables switch when disabled is true", () => {
    render(<UploadVisibilitySwitch visibility="Private" disabled onVisibilityChange={vi.fn()} />)

    expect(screen.getByRole("switch")).toHaveAttribute("aria-disabled", "true")
  })
})

describe("UploadDropzone", () => {
  it("invokes onFilesAdded when files are selected via file input", async () => {
    const user = userEvent.setup()
    const onFilesAdded = vi.fn()
    const { container } = render(<UploadDropzone disabled={false} onFilesAdded={onFilesAdded} />)

    const file = new File(["hello"], "hello.png", { type: "image/png" })
    const input = container.querySelector("input[type='file']") as HTMLInputElement
    await user.upload(input, file)

    expect(onFilesAdded).toHaveBeenCalledTimes(1)
    expect(input.value).toBe("")
  })

  it("handles dragOver, dragLeave, and drop with files", () => {
    const onFilesAdded = vi.fn()
    render(<UploadDropzone disabled={false} onFilesAdded={onFilesAdded} />)
    const dropButton = screen.getByRole("button", { name: /Choose files or drag and drop/i })
    const droppedFile = new File(["data"], "doc.pdf", { type: "application/pdf" })

    fireEvent.dragOver(dropButton, {
      dataTransfer: { types: ["Files"] },
    })
    expect(dropButton).toHaveClass("border-primary")

    fireEvent.dragLeave(dropButton, { relatedTarget: null })
    expect(dropButton).not.toHaveClass("border-primary")

    fireEvent.drop(dropButton, {
      dataTransfer: { files: [droppedFile] },
    })
    expect(onFilesAdded).toHaveBeenCalledTimes(1)
  })

  it("ignores drop events when disabled or empty", () => {
    const onFilesAdded = vi.fn()
    const { rerender } = render(<UploadDropzone disabled onFilesAdded={onFilesAdded} />)
    const dropButton = screen.getByRole("button", { name: /Choose files or drag and drop/i })

    fireEvent.drop(dropButton, {
      dataTransfer: { files: [new File(["x"], "a.pdf", { type: "application/pdf" })] },
    })
    expect(onFilesAdded).not.toHaveBeenCalled()

    rerender(<UploadDropzone disabled={false} onFilesAdded={onFilesAdded} />)
    fireEvent.drop(dropButton, {
      dataTransfer: { files: [] },
    })
    expect(onFilesAdded).not.toHaveBeenCalled()
  })
})

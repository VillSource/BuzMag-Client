// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import {
  FileResourceIcon,
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "./file-type-visual"

afterEach(() => {
  cleanup()
})

describe("FileResourceIcon", () => {
  it("renders an svg for each resource icon key", () => {
    const keys = ["hard-drive", "message-square", "user-circle", "folder"] as const
    for (const icon of keys) {
      const { container, unmount } = render(<FileResourceIcon icon={icon} className="size-4" />)
      expect(container.querySelector("svg")).toBeInTheDocument()
      unmount()
    }
  })
})

describe("FileTypeIcon", () => {
  it.each([
    ["photo.png", "Image", "bg-sky-500/12"],
    ["bundle.zip", "Archive", "bg-amber-500/12"],
    ["sheet.xlsx", "Document", "bg-emerald-500/12"],
    ["data.csv", "Document", "bg-emerald-500/12"],
    ["deck.pptx", "Document", "bg-orange-500/12"],
    ["report.pdf", "Document", "bg-rose-500/12"],
    ["readme.docx", "Document", "bg-indigo-500/12"],
    ["unknown.bin", null, "bg-muted"],
  ] as const)("renders expected style class for %s (%s)", (fileName, category, expectedClass) => {
    const { container } = render(<FileTypeIcon fileName={fileName} category={category} size="md" />)
    const wrapper = container.firstElementChild
    expect(wrapper).toHaveClass(expectedClass)
    expect(wrapper?.querySelector("svg")).toBeInTheDocument()
  })

  it("supports sm, md, and lg sizes", () => {
    const { container, rerender } = render(
      <FileTypeIcon fileName="a.pdf" category="Document" size="sm" />
    )
    expect(container.firstElementChild).toHaveClass("size-7")

    rerender(<FileTypeIcon fileName="a.pdf" category="Document" size="lg" />)
    expect(container.firstElementChild).toHaveClass("size-12")
  })
})

describe("FileVisibilityBadge", () => {
  it("renders Public and Private badges", () => {
    const { rerender } = render(<FileVisibilityBadge visibility="Public" />)
    expect(screen.getByText("Public")).toBeInTheDocument()

    rerender(<FileVisibilityBadge visibility="Private" />)
    expect(screen.getByText("Private")).toBeInTheDocument()
  })
})

describe("FileStatusBadge", () => {
  it("returns null for Available status", () => {
    const { container } = render(<FileStatusBadge status="Available" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders Quarantined and Pending badges for non-available statuses", () => {
    const { rerender } = render(<FileStatusBadge status="Quarantined" />)
    expect(screen.getByText("Quarantined")).toBeInTheDocument()

    rerender(<FileStatusBadge status="PendingUpload" />)
    expect(screen.getByText("Pending")).toBeInTheDocument()
  })
})

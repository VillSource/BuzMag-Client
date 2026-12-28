// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { FilesContentSkeleton, FilesWorkspaceSkeleton } from "./files-skeletons"

afterEach(() => {
  cleanup()
})

describe("FilesWorkspaceSkeleton", () => {
  it("renders accessible loading status region with skeleton placeholders", () => {
    const { container } = render(<FilesWorkspaceSkeleton />)
    expect(screen.getByRole("status", { name: "Loading files" })).toBeInTheDocument()
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBeGreaterThan(10)
  })
})

describe("FilesContentSkeleton", () => {
  it("renders grid skeleton cards for grid viewMode", () => {
    const { container } = render(<FilesContentSkeleton viewMode="grid" />)
    expect(container.firstElementChild).toHaveClass("grid")
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBeGreaterThan(8)
  })

  it("renders responsive list and mobile card skeletons for list viewMode", () => {
    const { container } = render(<FilesContentSkeleton viewMode="list" />)
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBeGreaterThan(10)
  })
})

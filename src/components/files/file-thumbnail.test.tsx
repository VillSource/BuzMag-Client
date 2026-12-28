// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { FileThumbnail } from "./file-thumbnail"

const mockCanDisplay = vi.hoisted(() => vi.fn(() => true))
const mockThumbState = vi.hoisted(() => ({
  src: null as string | null,
  isLoading: false,
  hasError: false,
  imageLoaded: false,
  handleImageLoad: vi.fn(),
  handleImageError: vi.fn(),
}))

vi.mock("@/lib/files/thumbnail-load-queue", () => ({
  canDisplayFileThumbnail: mockCanDisplay,
}))

vi.mock("@/hooks/use-element-visibility", () => ({
  useElementVisibility: () => ({
    ref: { current: null },
    isVisible: true,
    hasBeenVisible: true,
  }),
}))

vi.mock("@/hooks/use-file-thumbnail", () => ({
  useFileThumbnail: () => mockThumbState,
}))

function makeFile(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "user-1",
    originalFileName: "cover.png",
    contentType: "image/png",
    sizeBytes: 2048,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

beforeEach(() => {
  mockCanDisplay.mockReturnValue(true)
  mockThumbState.src = null
  mockThumbState.isLoading = false
  mockThumbState.hasError = false
  mockThumbState.imageLoaded = false
  mockThumbState.handleImageLoad.mockReset()
  mockThumbState.handleImageError.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("FileThumbnail", () => {
  it("returns null in banner variant when thumbnail cannot be displayed", () => {
    mockCanDisplay.mockReturnValue(false)
    const { container } = render(<FileThumbnail file={makeFile()} variant="banner" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders fallback icon in grid variant when thumbnail cannot be displayed", () => {
    mockCanDisplay.mockReturnValue(false)
    const { container } = render(<FileThumbnail file={makeFile()} variant="grid" />)
    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("renders loading skeleton while thumbnail is loading in grid variant", () => {
    mockThumbState.isLoading = true
    const { container } = render(<FileThumbnail file={makeFile()} variant="grid" />)
    expect(container.querySelector("[data-slot='skeleton']")).toBeInTheDocument()
  })

  it("renders image and wires load/error handlers in grid variant", () => {
    mockThumbState.src = "https://cdn.example.com/thumb.png"
    mockThumbState.imageLoaded = true

    render(<FileThumbnail file={makeFile()} variant="grid" />)
    const img = screen.getByRole("img", { name: "cover.png" })
    expect(img).toHaveClass("opacity-100")

    fireEvent.load(img)
    expect(mockThumbState.handleImageLoad).toHaveBeenCalled()

    fireEvent.error(img)
    expect(mockThumbState.handleImageError).toHaveBeenCalled()
  })

  it("renders fallback icon when thumbnail fails in banner variant", () => {
    mockThumbState.hasError = true
    const { container } = render(<FileThumbnail file={makeFile()} variant="banner" isTrashView />)
    expect(container.querySelector("svg")).toBeInTheDocument()
    expect(screen.queryByRole("img")).not.toBeInTheDocument()
  })
})

// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import PdfPreviewViewer from "./pdf-preview-viewer"

vi.mock("pdfjs-dist/build/pdf.worker.min.mjs?url", () => ({
  default: "/mock-worker.js",
}))

vi.mock("react-pdf/dist/Page/AnnotationLayer.css", () => ({}))
vi.mock("react-pdf/dist/Page/TextLayer.css", () => ({}))

const mockDocState = vi.hoisted(() => ({
  triggerLoadPages: 3 as number | null,
  showError: false,
}))

vi.mock("react-pdf", async () => {
  const React = await import("react")
  return {
    pdfjs: { GlobalWorkerOptions: { workerSrc: "" } },
    Document: ({
      children,
      error,
      loading,
      onLoadSuccess,
    }: {
      children: React.ReactNode
      error: React.ReactNode
      loading: React.ReactNode
      onLoadSuccess: (info: { numPages: number }) => void
    }) => {
      React.useEffect(() => {
        if (mockDocState.triggerLoadPages !== null && !mockDocState.showError) {
          onLoadSuccess({ numPages: mockDocState.triggerLoadPages })
        }
      }, [onLoadSuccess])
      if (mockDocState.showError) {
        return <div data-testid="doc-error">{error}</div>
      }
      return (
        <div data-testid="doc">{mockDocState.triggerLoadPages === null ? loading : children}</div>
      )
    },
    Page: ({ pageNumber }: { pageNumber: number }) => (
      <div data-testid={`pdf-page-${pageNumber}`}>Page {pageNumber}</div>
    ),
  }
})

class MockResizeObserver {
  observe() {
    // noop
  }
  disconnect() {
    // noop
  }
}

class MockIntersectionObserver {
  observe() {
    // noop
  }
  disconnect() {
    // noop
  }
}

beforeEach(() => {
  mockDocState.triggerLoadPages = 3
  mockDocState.showError = false
  vi.stubGlobal("ResizeObserver", MockResizeObserver)
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver)
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
})

describe("PdfPreviewViewer", () => {
  it("renders pages and toolbar after PDF loads", async () => {
    const user = userEvent.setup()
    render(<PdfPreviewViewer previewUrl="https://cdn.example.com/doc.pdf" fullScreen />)

    expect(await screen.findByTestId("pdf-page-1")).toBeInTheDocument()
    expect(screen.getByTestId("pdf-page-2")).toBeInTheDocument()
    expect(screen.getByTestId("pdf-page-3")).toBeInTheDocument()
    expect(screen.getByText("/ 3")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Next page" }))
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it("renders error fallback with external link and retry button", async () => {
    const user = userEvent.setup()
    mockDocState.showError = true

    render(<PdfPreviewViewer previewUrl="https://cdn.example.com/broken.pdf" />)

    expect(screen.getByText("Failed to load PDF")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open in new tab" })).toHaveAttribute(
      "href",
      "https://cdn.example.com/broken.pdf"
    )

    mockDocState.showError = false
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(await screen.findByTestId("pdf-page-1")).toBeInTheDocument()
  })

  it("hides toolbar while loading", () => {
    mockDocState.triggerLoadPages = null
    render(<PdfPreviewViewer previewUrl="https://cdn.example.com/loading.pdf" />)

    expect(screen.getByText("Loading PDF...")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Next page" })).not.toBeInTheDocument()
  })
})

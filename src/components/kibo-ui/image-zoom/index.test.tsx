// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ImageZoom } from "@/components/kibo-ui/image-zoom"

class MockResizeObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", MockResizeObserver)
})

afterEach(() => {
  cleanup()
})

describe("ImageZoom", () => {
  it("renders wrapped image content with custom container className", () => {
    const { container } = render(
      <ImageZoom className="zoom-wrapper-class">
        <img src="https://cdn.example.com/photo.png" alt="Preview photo" />
      </ImageZoom>
    )

    const img = screen.getByRole("img", { name: "Preview photo" })
    expect(img).toHaveAttribute("src", "https://cdn.example.com/photo.png")
    expect(container.firstChild).toHaveClass("zoom-wrapper-class")
  })

  it("supports controlled isZoomed and onZoomChange props without throwing", () => {
    const onZoomChange = vi.fn()

    expect(() =>
      render(
        <ImageZoom isZoomed={false} onZoomChange={onZoomChange} backdropClassName="custom-backdrop">
          <img src="https://cdn.example.com/diagram.png" alt="Diagram" />
        </ImageZoom>
      )
    ).not.toThrow()

    expect(screen.getByRole("img", { name: "Diagram" })).toBeInTheDocument()
  })
})

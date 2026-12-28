// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { RouteLoadingBar } from "@/components/shell/route-loading-bar"

afterEach(() => {
  cleanup()
})

describe("RouteLoadingBar", () => {
  it("renders visible bar with aria-hidden false and progress value", () => {
    const { container } = render(<RouteLoadingBar visible={true} progress={65} />)

    const wrapper = container.firstElementChild
    expect(wrapper).toHaveAttribute("aria-hidden", "false")
    expect(wrapper).toHaveClass("opacity-100")

    const progressbar = screen.getByRole("progressbar")
    expect(progressbar).toHaveAttribute("aria-valuenow", "65")
  })

  it("hides bar when visible is false", () => {
    const { container } = render(<RouteLoadingBar visible={false} progress={0} />)

    const wrapper = container.firstElementChild
    expect(wrapper).toHaveAttribute("aria-hidden", "true")
    expect(wrapper).toHaveClass("opacity-0")
  })
})

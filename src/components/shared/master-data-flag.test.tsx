// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { MasterDataFlag } from "./master-data-flag"

afterEach(() => {
  cleanup()
})

describe("MasterDataFlag", () => {
  it("renders a flag svg for valid country, language, and currency codes", () => {
    const { container: country } = render(<MasterDataFlag kind="country" code="US" />)
    expect(country.querySelector("svg")).toHaveAttribute("aria-hidden", "true")

    const { container: language } = render(<MasterDataFlag kind="language" code="fr-CA" />)
    expect(language.querySelector("svg")).toHaveAttribute("aria-hidden", "true")

    const { container: currency } = render(<MasterDataFlag kind="currency" code="EUR" />)
    expect(currency.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("handles lowercase and whitespace-padded codes", () => {
    const { container } = render(<MasterDataFlag kind="country" code="  gb  " />)
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true")
  })

  it("renders fallback icons for missing or invalid codes by default", () => {
    const { container: c1 } = render(<MasterDataFlag kind="country" code={null} />)
    expect(c1.querySelector("svg")).toHaveClass("lucide-globe")

    const { container: c2 } = render(<MasterDataFlag kind="language" code="" />)
    expect(c2.querySelector("svg")).toHaveClass("lucide-languages")

    const { container: c3 } = render(<MasterDataFlag kind="currency" code="XAU" />)
    expect(c3.querySelector("svg")).toHaveClass("lucide-coins")
  })

  it("renders nothing when showFallbackIcon is false and code cannot be resolved", () => {
    const { container } = render(
      <MasterDataFlag kind="currency" code="XXX" showFallbackIcon={false} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("applies custom className to both flag and fallback icon", () => {
    const { container: flag } = render(
      <MasterDataFlag kind="country" code="US" className="custom-flag" />
    )
    expect(flag.querySelector("svg")).toHaveClass("custom-flag")

    const { container: fallback } = render(
      <MasterDataFlag kind="country" code={undefined} className="custom-fallback" />
    )
    expect(fallback.querySelector("svg")).toHaveClass("custom-fallback")
  })
})

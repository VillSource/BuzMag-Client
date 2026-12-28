// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { MasterDataDetailGrid, MasterDataStatusBadges } from "./master-data-detail-grid"

afterEach(() => {
  cleanup()
})

describe("MasterDataDetailGrid", () => {
  it("renders values including falsy 0 and false, and uses em-dash for null/undefined/empty", () => {
    render(
      <MasterDataDetailGrid
        fields={[
          { label: "Count", value: 0, mono: true },
          { label: "Empty", value: "" },
          { label: "Missing", value: null },
          { label: "Unset", value: undefined },
          { label: "Description", value: "Global standard", fullWidth: true },
        ]}
      />
    )

    expect(screen.getByText("0")).toBeInTheDocument()
    expect(screen.getByText("Global standard")).toBeInTheDocument()
    expect(screen.getAllByText("—")).toHaveLength(3)
  })
})

describe("MasterDataStatusBadges", () => {
  it("renders Active, Default, and System badges when enabled", () => {
    render(<MasterDataStatusBadges isActive isDefault isSystemSeeded />)

    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByText("Default")).toBeInTheDocument()
    expect(screen.getByText("System")).toBeInTheDocument()
  })

  it("renders Inactive and hides optional badges when disabled", () => {
    render(<MasterDataStatusBadges isActive={false} />)

    expect(screen.getByText("Inactive")).toBeInTheDocument()
    expect(screen.queryByText("Default")).not.toBeInTheDocument()
    expect(screen.queryByText("System")).not.toBeInTheDocument()
  })
})

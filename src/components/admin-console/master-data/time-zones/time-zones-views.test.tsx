// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { TimeZoneDto } from "@/api/generated/types/TimeZoneDto"
import { TimeZoneDetailPanel, TimeZoneMobileList, TimeZonesTable } from "./time-zones-views"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

afterEach(() => {
  cleanup()
})

const tzDst: TimeZoneDto = {
  code: "America/New_York",
  windowsId: "Eastern Standard Time",
  name: "Eastern Time",
  internationalName: "Eastern Time (US & Canada)",
  countryCode: "US",
  baseUtcOffsetMinutes: -300,
  utcOffsetLabel: "UTC-05:00",
  supportsDaylightSaving: true,
  standardAbbreviation: "EST",
  daylightAbbreviation: "EDT",
  isActive: true,
  isSystemSeeded: true,
  sortOrder: 0,
}

const tzFixed: TimeZoneDto = {
  code: "UTC",
  windowsId: "UTC",
  name: "Coordinated Universal Time",
  internationalName: "UTC",
  countryCode: null,
  baseUtcOffsetMinutes: 0,
  utcOffsetLabel: "UTC+00:00",
  supportsDaylightSaving: false,
  standardAbbreviation: "UTC",
  daylightAbbreviation: "UTC",
  isActive: false,
  isSystemSeeded: true,
  sortOrder: 1,
}

describe("TimeZonesTable", () => {
  it("renders rows with abbreviations and invokes onSelect on click", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(<TimeZonesTable items={[tzDst, tzFixed]} onSelect={onSelect} />)

    expect(screen.getByText("America/New_York")).toBeInTheDocument()
    expect(screen.getByText("EST / EDT")).toBeInTheDocument()
    expect(screen.getAllByText("DST")).toHaveLength(2)
    expect(screen.getByText("Fixed")).toBeInTheDocument()
    expect(screen.getByText("Active")).toBeInTheDocument()
    expect(screen.getByText("Inactive")).toBeInTheDocument()

    await user.click(screen.getByText("America/New_York"))
    expect(onSelect).toHaveBeenCalledWith(tzDst)
  })
})

describe("TimeZoneMobileList", () => {
  it("renders mobile rows and selects item on click", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(<TimeZoneMobileList items={[tzDst]} onSelect={onSelect} />)

    await user.click(screen.getByRole("button", { name: /America\/New_York/i }))
    expect(onSelect).toHaveBeenCalledWith(tzDst)
  })
})

describe("TimeZoneDetailPanel", () => {
  it("renders selected time zone details including falsy 0 sortOrder and offset", () => {
    render(<TimeZoneDetailPanel selected={tzDst} onClose={vi.fn()} />)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getAllByText("America/New_York")).toHaveLength(2)
    expect(screen.getByText("Eastern Standard Time")).toBeInTheDocument()
    expect(screen.getByText("-300")).toBeInTheDocument()
    expect(screen.getByText("0")).toBeInTheDocument()
    expect(screen.getByText("Supported")).toBeInTheDocument()
  })

  it("stays hidden when selected is null", () => {
    render(<TimeZoneDetailPanel selected={null} onClose={vi.fn()} />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})

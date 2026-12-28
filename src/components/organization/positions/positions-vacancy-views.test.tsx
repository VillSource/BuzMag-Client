// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  VacancyDesktopTable,
  VacancyMobileList,
} from "@/components/organization/positions/positions-vacancy-views"

const rows = [
  {
    positionRefId: "p-1",
    positionCode: "POS-1",
    title: "DevOps",
    headcount: 2,
    filledCount: 1,
    vacancyCount: 1,
    isVacant: true,
    isActive: true,
  },
  {
    positionRefId: "p-2",
    positionCode: "POS-2",
    title: "Overfilled",
    headcount: 0,
    filledCount: 5,
    vacancyCount: 0,
    isVacant: false,
    isActive: true,
  },
]

describe("positions-vacancy-views", () => {
  afterEach(cleanup)

  it("renders VacancyDesktopTable with clamped percentage and vacant/full badges", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    render(<VacancyDesktopTable items={rows} onInspect={onInspect} />)

    expect(screen.getByText("50%")).toBeInTheDocument()
    expect(screen.getByText("100%")).toBeInTheDocument()
    expect(screen.getByText("1 vacant")).toBeInTheDocument()
    expect(screen.getByText("Full")).toBeInTheDocument()

    await user.click(screen.getByText("DevOps"))
    expect(onInspect).toHaveBeenCalledWith("p-1")
  })

  it("renders VacancyMobileList cards", () => {
    render(<VacancyMobileList items={rows} onInspect={vi.fn()} />)
    expect(screen.getByText("1 open")).toBeInTheDocument()
    expect(screen.getByText("Filled")).toBeInTheDocument()
  })
})

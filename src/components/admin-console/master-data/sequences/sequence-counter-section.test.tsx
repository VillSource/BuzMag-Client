// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SeedCounterModal, SequenceCountersSection } from "./sequence-counter-section"

const mockUseCounters = vi.fn()
const mockSeedMutate = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-sequences", () => ({
  useNumberSequenceCountersQuery: (code: string) => mockUseCounters(code),
  useNumberSequenceMutations: () => ({
    seedCounter: { isPending: false, mutate: mockSeedMutate },
  }),
}))

beforeEach(() => {
  mockSeedMutate.mockReset()
  mockUseCounters.mockReturnValue({
    isLoading: false,
    data: [
      {
        refId: "cnt-1",
        scopeBucketKey: "GLOBAL",
        periodBucketKey: "2026",
        lastFormattedNumber: "INV-2026-0005",
        allocatedCount: 5,
        lastValue: 5,
      },
    ],
  })
})

afterEach(() => {
  cleanup()
})

describe("SequenceCountersSection", () => {
  it("renders allocated counters and triggers onOpenSeed", async () => {
    const user = userEvent.setup()
    const onOpenSeed = vi.fn()
    render(<SequenceCountersSection ruleCode="INV-DEFAULT" onOpenSeed={onOpenSeed} />)

    expect(screen.getByText("GLOBAL / 2026")).toBeInTheDocument()
    expect(screen.getByText("#5")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Seed Counter" }))
    expect(onOpenSeed).toHaveBeenCalledTimes(1)
  })

  it("shows empty message when no counters exist", () => {
    mockUseCounters.mockReturnValue({ isLoading: false, data: [] })
    render(<SequenceCountersSection ruleCode="INV-DEFAULT" onOpenSeed={vi.fn()} />)
    expect(screen.getByText("No counters allocated yet for this rule.")).toBeInTheDocument()
  })
})

describe("SeedCounterModal", () => {
  it("defaults empty scope/period to GLOBAL/ALL and submits lastValue", async () => {
    const user = userEvent.setup()
    render(
      <SeedCounterModal
        open
        ruleCode="INV-DEFAULT"
        defaultScope="   "
        defaultPeriod=""
        onOpenChange={vi.fn()}
      />
    )

    await user.clear(screen.getByLabelText("Last Value"))
    await user.type(screen.getByLabelText("Last Value"), "42")
    await user.click(screen.getByRole("button", { name: "Seed Counter" }))

    expect(mockSeedMutate).toHaveBeenCalledWith(
      {
        path: { code: "INV-DEFAULT" },
        body: { scopeBucketKey: "GLOBAL", periodBucketKey: "ALL", lastValue: 42 },
      },
      expect.any(Object)
    )
  })
})

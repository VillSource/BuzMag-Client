// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerHireModal } from "@/components/people/workers/worker-hire-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
  useOrgCostCenterOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeoplePersonOptions: () => ({ options: [] }),
  usePeopleWorkerTypeOptions: () => ({ options: [] }),
  usePeopleEngagementCategoryOptions: () => ({ options: [] }),
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

describe("WorkerHireModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed", () => {
    const { container } = render(
      <WorkerHireModal open={false} isPending={false} onOpenChange={vi.fn()} onHire={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("validates required worker code and submits trimmed hire payload", async () => {
    const user = userEvent.setup()
    const onHire = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <WorkerHireModal
        open
        defaultPersonRefId="per-1"
        defaultLegalEntityRefId="le-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onHire={onHire}
      />
    )

    const submitBtn = screen.getByRole("button", { name: "Hire worker" })
    expect(submitBtn).toBeDisabled()

    await user.type(screen.getByLabelText("Worker code *"), "  EMP-900  ")
    expect(submitBtn).toBeEnabled()

    await user.click(submitBtn)
    expect(onHire).toHaveBeenCalledWith(
      expect.objectContaining({
        personRefId: "per-1",
        legalEntityRefId: "le-1",
        workerCode: "EMP-900",
        workerType: "Employee",
        engagementCategory: "FullTimePermanent",
        hasProbation: false,
        initialPrimaryPosition: null,
        initialCostAllocations: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

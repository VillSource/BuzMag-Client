// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  WorkerHireFields,
  type HireWorkerFormState,
} from "@/components/people/workers/worker-hire-fields"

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

const baseForm: HireWorkerFormState = {
  personRefId: "per-1",
  legalEntityRefId: "le-1",
  workerCode: "",
  workerType: "Employee",
  engagementCategory: "FullTimePermanent",
  hireDate: "2026-05-01",
  hasProbation: false,
  probationEndDate: "",
  expectedEndDate: "",
  noticePeriodDays: "",
  isPrimaryRelationship: true,
  seedPositionRefId: "",
  seedFtePercentage: "100",
  seedTaxBranchRefId: "",
  seedCostCenterRefId: "",
  reason: "",
}

describe("WorkerHireFields", () => {
  afterEach(() => {
    cleanup()
  })

  it("shows probation end date only when hasProbation is true and FTE % when seed position is selected", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    const { rerender } = render(<WorkerHireFields form={baseForm} onChange={onChange} />)
    expect(screen.queryByLabelText("Probation end date *")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("FTE %")).not.toBeInTheDocument()

    await user.type(screen.getByLabelText("Worker code *"), "E")
    expect(onChange).toHaveBeenCalledWith("workerCode", "E")

    rerender(
      <WorkerHireFields
        form={{ ...baseForm, hasProbation: true, seedPositionRefId: "pos-1" }}
        onChange={onChange}
      />
    )
    expect(screen.getByLabelText("Probation end date *")).toBeInTheDocument()
    expect(screen.getByLabelText("FTE %")).toBeInTheDocument()
  })
})

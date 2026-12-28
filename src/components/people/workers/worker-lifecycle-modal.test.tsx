// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkRelationshipDetailDto } from "@/api/generated/types/WorkRelationshipDetailDto"
import type { usePeopleWorkerMutations } from "@/hooks/use-people-workers"
import { WorkerLifecycleModal } from "@/components/people/workers/worker-lifecycle-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgPositionLookupOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleTerminationCategoryOptions: () => ({
    options: [
      { value: "Voluntary", label: "Voluntary", description: null, disable: false, metadata: {} },
    ],
  }),
  usePeopleEngagementCategoryOptions: () => ({
    options: [
      {
        value: "FullTimePermanent",
        label: "Full Time",
        description: null,
        disable: false,
        metadata: {},
      },
    ],
  }),
}))

const worker = {
  referenceId: "wr-1",
  legalEntityRefId: "le-1",
  workerCode: "EMP-001",
  fullName: "Jane Doe",
  engagementCategory: "FullTimePermanent",
} as WorkRelationshipDetailDto

function createMutations(overrides?: Partial<ReturnType<typeof usePeopleWorkerMutations>>) {
  return {
    isTransitionPending: false,
    cancelPreHire: vi.fn().mockResolvedValue(undefined),
    extendProbation: vi.fn().mockResolvedValue(undefined),
    terminateWorker: vi.fn().mockResolvedValue(undefined),
    rehireWorker: vi.fn().mockResolvedValue(undefined),
    confirmProbation: vi.fn().mockResolvedValue(undefined),
    startLeave: vi.fn().mockResolvedValue(undefined),
    returnFromLeave: vi.fn().mockResolvedValue(undefined),
    suspendWorker: vi.fn().mockResolvedValue(undefined),
    reinstateWorker: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as unknown as ReturnType<typeof usePeopleWorkerMutations>
}

describe("WorkerLifecycleModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when kind or worker is null", () => {
    const { container } = render(
      <WorkerLifecycleModal
        kind={null}
        worker={worker}
        mutations={createMutations()}
        onClose={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("executes cancel-pre-hire without requiring a date", async () => {
    const user = userEvent.setup()
    const mutations = createMutations()
    const onClose = vi.fn()

    render(
      <WorkerLifecycleModal
        kind="cancel-pre-hire"
        worker={worker}
        mutations={mutations}
        onClose={onClose}
      />
    )

    await user.type(screen.getByPlaceholderText("Record business reason..."), "  No show  ")
    await user.click(screen.getByRole("button", { name: "Confirm" }))

    expect(mutations.cancelPreHire).toHaveBeenCalledWith("wr-1", { reason: "No show" })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("executes terminate transition with default Voluntary category and rehire eligibility", async () => {
    const user = userEvent.setup()
    const mutations = createMutations()
    const onClose = vi.fn()

    render(
      <WorkerLifecycleModal
        kind="terminate"
        worker={worker}
        mutations={mutations}
        onClose={onClose}
      />
    )

    expect(screen.getByText("Terminate work relationship")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Confirm" }))

    expect(mutations.terminateWorker).toHaveBeenCalledWith(
      "wr-1",
      expect.objectContaining({
        terminationCategory: "Voluntary",
        isEligibleForRehire: true,
        reason: null,
      })
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

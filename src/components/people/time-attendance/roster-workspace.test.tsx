// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RosterWorkspace } from "@/components/people/time-attendance/roster-workspace"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleWorkerOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-shifts", () => ({
  useShiftDefinitionsQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-people-schedules", () => ({
  useWorkScheduleTemplatesQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-people-roster", () => ({
  useRosterMutations: () => ({
    isAssigning: false,
    isSavingRoster: false,
    isBulkPublishing: false,
    assignSchedule: vi.fn(),
    updateAssignment: vi.fn(),
    deleteAssignment: vi.fn(),
    upsertRoster: vi.fn(),
    publishRoster: vi.fn(),
    deleteRoster: vi.fn(),
    bulkPublish: vi.fn(),
  }),
}))

vi.mock("@/components/people/time-attendance/worker-schedule-calendar-view", () => ({
  WorkerScheduleCalendarView: () => <div data-testid="worker-calendar-view" />,
}))

vi.mock("@/components/people/time-attendance/team-roster-matrix-view", () => ({
  TeamRosterMatrixView: () => <div data-testid="team-matrix-view" />,
}))

vi.mock("@/components/people/time-attendance/roster-bulk-publish-modal", () => ({
  RosterBulkPublishModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="bulk-modal" /> : null,
}))

describe("RosterWorkspace", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("switches between Worker Calendar and Team Matrix and opens Bulk Publish modal", async () => {
    const user = userEvent.setup()
    render(<RosterWorkspace />)

    expect(screen.getByTestId("worker-calendar-view")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /team matrix/i }))
    expect(screen.getByTestId("team-matrix-view")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /bulk publish/i }))
    expect(screen.getByTestId("bulk-modal")).toBeInTheDocument()
  })
})

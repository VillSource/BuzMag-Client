// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import { LeaveRequestDetailPanel } from "@/components/people/leave/requests/leave-request-detail-panel"

const mockNavigate = vi.fn()
const mockDownload = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-files-queries", () => ({
  useFileMetadataDetailQuery: () => ({
    data: { originalFileName: "medical-cert.pdf", publicUrl: null },
  }),
  useFilesDownloadMutation: () => ({
    isPending: false,
    mutateAsync: mockDownload,
  }),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveRequestStatusOptions: () => ({ labelMap: new Map() }),
  useLeaveDayPortionOptions: () => ({ labelMap: new Map() }),
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map() }),
  useWorkflowDispatchStatusOptions: () => ({ labelMap: new Map() }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useEffectiveDayTypeOptions: () => ({ labelMap: new Map() }),
}))

function createRequest(overrides?: Partial<LeaveRequestDto>): LeaveRequestDto {
  return {
    refId: "lr-1",
    requestNo: "LR-2026-001",
    employeeRefId: "emp-1",
    leaveTypeRefId: "lt-1",
    status: "DRAFT",
    startDate: "2026-06-01T00:00:00Z",
    endDate: "2026-06-03T00:00:00Z",
    portion: "FULL_DAY",
    totalUnits: 3,
    unitType: "DAY",
    policyYear: 2026,
    reason: "Family trip",
    currentWorkflowInstanceId: null,
    externalWorkflowStatus: null,
    attachmentRefs: ["file-1"],
    days: [
      {
        leaveDate: "2026-06-01T00:00:00Z",
        portion: "FULL_DAY",
        resolvedDayType: "WORKDAY",
        wasCounted: true,
        deductedUnits: 1,
      },
    ],
    ...overrides,
  } as LeaveRequestDto
}

describe("LeaveRequestDetailPanel", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows error state and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <LeaveRequestDetailPanel
        open
        request={null}
        isError
        onRetry={onRetry}
        isActing={false}
        onOpenChange={vi.fn()}
        onEditDraft={vi.fn()}
        onSubmitDraft={vi.fn()}
        onTriggerAction={vi.fn()}
      />
    )

    expect(screen.getByText("Could not load leave request")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("shows Edit and Submit actions for DRAFT requests and downloads attachments", async () => {
    const user = userEvent.setup()
    const onEditDraft = vi.fn()
    const onSubmitDraft = vi.fn()
    const req = createRequest({ status: "DRAFT" })
    mockDownload.mockResolvedValue(undefined)

    render(
      <LeaveRequestDetailPanel
        open
        request={req}
        workerName="Jane Doe"
        leaveTypeName="Annual Leave"
        isActing={false}
        onOpenChange={vi.fn()}
        onEditDraft={onEditDraft}
        onSubmitDraft={onSubmitDraft}
        onTriggerAction={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: /edit/i }))
    expect(onEditDraft).toHaveBeenCalledWith(req)

    await user.click(screen.getByRole("button", { name: /submit/i }))
    expect(onSubmitDraft).toHaveBeenCalledWith(req)

    await user.click(screen.getByRole("button", { name: /medical-cert\.pdf/i }))
    expect(mockDownload).toHaveBeenCalledWith({
      id: "file-1",
      originalFileName: "medical-cert.pdf",
      publicUrl: null,
    })
  })

  it("shows decision actions and workflow link for SUBMITTED request with workflow", async () => {
    const user = userEvent.setup()
    const onTriggerAction = vi.fn()
    const req = createRequest({
      status: "SUBMITTED",
      currentWorkflowInstanceId: "wf-99",
    })

    render(
      <LeaveRequestDetailPanel
        open
        request={req}
        isActing={false}
        onOpenChange={vi.fn()}
        onEditDraft={vi.fn()}
        onSubmitDraft={vi.fn()}
        onTriggerAction={onTriggerAction}
      />
    )

    await user.click(screen.getByRole("button", { name: /approve/i }))
    expect(onTriggerAction).toHaveBeenCalledWith(req, "approve")

    await user.click(screen.getByRole("button", { name: /return/i }))
    expect(onTriggerAction).toHaveBeenCalledWith(req, "return")

    await user.click(screen.getByRole("button", { name: /reject/i }))
    expect(onTriggerAction).toHaveBeenCalledWith(req, "reject")

    await user.click(screen.getByRole("button", { name: /cancel request/i }))
    expect(onTriggerAction).toHaveBeenCalledWith(req, "cancel")

    await user.click(screen.getByRole("button", { name: /workflow/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/workflows/running/$instanceId",
      params: { instanceId: "wf-99" },
    })
  })

  it("hides Approve/Return/Reject when SUBMITTED request has no workflow instance", () => {
    render(
      <LeaveRequestDetailPanel
        open
        request={createRequest({ status: "SUBMITTED", currentWorkflowInstanceId: null })}
        isActing={false}
        onOpenChange={vi.fn()}
        onEditDraft={vi.fn()}
        onSubmitDraft={vi.fn()}
        onTriggerAction={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: /cancel request/i })).toBeInTheDocument()
  })
})

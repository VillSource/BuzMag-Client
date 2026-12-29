// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { act, cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveCalculationResultDto } from "@/api/generated/types/LeaveCalculationResultDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { LeaveRequestComposerModal } from "@/components/people/leave/requests/leave-request-composer-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map([["DAY", "days"]]) }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useEffectiveDayTypeOptions: () => ({ labelMap: new Map() }),
}))

vi.mock("@/components/people/leave/requests/leave-request-composer-body", () => ({
  LeaveRequestComposerFields: ({
    form,
    previewError,
    onPatch,
  }: {
    form: { startDate: string; endDate: string; attachmentRefs: string[] }
    previewError: string | null
    onPatch: (p: Record<string, unknown>) => void
  }) => (
    <div>
      {previewError && <div role="alert">{previewError}</div>}
      <button
        type="button"
        onClick={() => onPatch({ startDate: "2026-07-10", endDate: "2026-07-01" })}
      >
        Set invalid range
      </button>
      <button
        type="button"
        onClick={() => onPatch({ startDate: "2026-07-01", endDate: "2026-07-02" })}
      >
        Set valid range
      </button>
      <button type="button" onClick={() => onPatch({ attachmentRefs: ["att-1"] })}>
        Attach file
      </button>
      <span>{form.startDate}</span>
    </div>
  ),
}))

const workerOptions = [{ value: "emp-1", label: "Alice" }] as UnifiedOptionItemDto[]

const leaveTypes = [
  {
    refId: "lt-1",
    code: "AL",
    name: "Annual Leave",
    requiresAttachment: false,
    allowNegativeBalance: false,
  },
] as LeaveTypeDto[]

const validPreview = {
  availableBalance: 10,
  totalUnits: 2,
  unitType: "DAY",
  hasOverlap: false,
  hasSufficientBalance: true,
  validationErrors: [],
  days: [],
} as LeaveCalculationResultDto

describe("LeaveRequestComposerModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when open is false", () => {
    const { container } = render(
      <LeaveRequestComposerModal
        open={false}
        draft={null}
        workerOptions={workerOptions}
        leaveTypes={leaveTypes}
        isPending={false}
        onOpenChange={vi.fn()}
        onPreview={vi.fn()}
        onCreateDraft={vi.fn()}
        onUpdateDraft={vi.fn()}
        onSubmitRequest={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("disables Save Draft and Save & Submit when startDate > endDate", async () => {
    const user = userEvent.setup()
    render(
      <LeaveRequestComposerModal
        open
        draft={null}
        workerOptions={workerOptions}
        leaveTypes={leaveTypes}
        isPending={false}
        onOpenChange={vi.fn()}
        onPreview={vi.fn().mockResolvedValue(validPreview)}
        onCreateDraft={vi.fn()}
        onUpdateDraft={vi.fn()}
        onSubmitRequest={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Set invalid range" }))
    expect(screen.getByRole("alert")).toHaveTextContent("End date must be on or after start date.")
    expect(screen.getByRole("button", { name: "Save Draft" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /save & submit/i })).toBeDisabled()
  })

  it("blocks preview, save, and submit when the selected leave type allows no portion", async () => {
    vi.useFakeTimers()
    const onPreview = vi.fn().mockResolvedValue(validPreview)
    const onCreateDraft = vi.fn()
    const onSubmitRequest = vi.fn()

    try {
      render(
        <LeaveRequestComposerModal
          open
          draft={null}
          workerOptions={workerOptions}
          leaveTypes={[
            {
              ...leaveTypes[0],
              allowFullDay: false,
              allowHalfDay: false,
              allowHour: false,
            },
          ]}
          isPending={false}
          onOpenChange={vi.fn()}
          onPreview={onPreview}
          onCreateDraft={onCreateDraft}
          onUpdateDraft={vi.fn()}
          onSubmitRequest={onSubmitRequest}
        />
      )

      await act(() => vi.advanceTimersByTimeAsync(350))
      const saveDraft = screen.getByRole("button", { name: "Save Draft" })
      const saveAndSubmit = screen.getByRole("button", { name: "Save & Submit" })
      expect(saveDraft).toBeDisabled()
      expect(saveAndSubmit).toBeDisabled()
      saveDraft.click()
      saveAndSubmit.click()
      expect(onPreview).not.toHaveBeenCalled()
      expect(onCreateDraft).not.toHaveBeenCalled()
      expect(onSubmitRequest).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it("saves draft and submits after a valid preview resolves", async () => {
    const user = userEvent.setup()
    const onPreview = vi.fn().mockResolvedValue(validPreview)
    const onCreateDraft = vi.fn().mockResolvedValue("req-new")
    const onSubmitRequest = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveRequestComposerModal
        open
        draft={null}
        workerOptions={workerOptions}
        leaveTypes={leaveTypes}
        isPending={false}
        onOpenChange={onOpenChange}
        onPreview={onPreview}
        onCreateDraft={onCreateDraft}
        onUpdateDraft={vi.fn()}
        onSubmitRequest={onSubmitRequest}
      />
    )

    await waitFor(
      () => {
        expect(screen.getByRole("button", { name: /save & submit/i })).toBeEnabled()
      },
      { timeout: 1500 }
    )

    await user.click(screen.getByRole("button", { name: /save & submit/i }))

    await waitFor(() => {
      expect(onCreateDraft).toHaveBeenCalledTimes(1)
      expect(onSubmitRequest).toHaveBeenCalledWith("req-new")
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("blocks Save & Submit when attachment is required and missing", async () => {
    const user = userEvent.setup()
    const onPreview = vi.fn().mockResolvedValue(validPreview)

    render(
      <LeaveRequestComposerModal
        open
        draft={null}
        workerOptions={workerOptions}
        leaveTypes={[{ ...leaveTypes[0], requiresAttachment: true }]}
        isPending={false}
        onOpenChange={vi.fn()}
        onPreview={onPreview}
        onCreateDraft={vi.fn()}
        onUpdateDraft={vi.fn()}
        onSubmitRequest={vi.fn()}
      />
    )

    await waitFor(() => expect(onPreview).toHaveBeenCalled(), { timeout: 1500 })
    expect(screen.getByRole("button", { name: /save & submit/i })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Attach file" }))
    expect(screen.getByRole("button", { name: /save & submit/i })).toBeEnabled()
  })
})

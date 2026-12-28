// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ApprovalActionConfirmModal } from "@/components/approvals/approval-action-confirm-modal"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

function createAction(overrides?: Partial<EligibleApprovalAction>): EligibleApprovalAction {
  return {
    key: "assign-1::Approve",
    eventName: "Approve",
    action: "Approve",
    assignmentRefId: "assign-1",
    uiMeta: {
      requireComment: false,
      allowComment: true,
    },
    rawMetadata: null,
    ...overrides,
  }
}

describe("ApprovalActionConfirmModal", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders nothing when action is null", () => {
    const { container } = render(
      <ApprovalActionConfirmModal
        open
        action={null}
        documentTitle="Purchase Order #42"
        documentReference="PO-0042"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("renders default confirmation dialog on desktop with document details", () => {
    render(
      <ApprovalActionConfirmModal
        open
        action={createAction()}
        documentTitle="Purchase Order #42"
        documentReference="PO-0042"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Confirm Approve")).toBeInTheDocument()
    expect(
      screen.getByText('Are you sure you want to submit "Approve" for this document?')
    ).toBeInTheDocument()
    expect(screen.getByText("Purchase Order #42")).toBeInTheDocument()
    expect(screen.getByText("PO-0042")).toBeInTheDocument()
    expect(screen.getByLabelText("Comment (optional)")).toBeInTheDocument()
  })

  it("renders mobile Drawer frame when useIsMobile returns true", () => {
    mockUseIsMobile.mockReturnValue(true)

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction({
          uiMeta: {
            label: "Send Back",
            confirmTitle: "Return Document",
            confirmMessage: "Please explain what needs revision.",
            description: "Moves the task back to the initiator.",
            requireComment: true,
            allowComment: true,
            commentLabel: "Reason",
            commentPlaceholder: "Enter revision reason",
          },
        })}
        documentTitle="Expense Claim"
        documentReference="EXP-100"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.getByText("Return Document")).toBeInTheDocument()
    expect(screen.getByText("Moves the task back to the initiator.")).toBeInTheDocument()
    expect(screen.getByText("Please explain what needs revision.")).toBeInTheDocument()
    expect(screen.getByLabelText("Reason *")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Enter revision reason")).toBeInTheDocument()
  })

  it("rejects empty and whitespace-only comments when requireComment is true", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction({
          action: "Reject",
          eventName: "Reject",
          uiMeta: {
            requireComment: true,
            allowComment: true,
          },
        })}
        documentTitle="Invoice #9"
        documentReference="INV-9"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={onConfirm}
      />
    )

    const confirmBtn = screen.getByRole("button", { name: "Reject" })
    expect(confirmBtn).toBeDisabled()

    const textarea = screen.getByLabelText("Comment *")
    await user.type(textarea, "   \t  ")
    expect(confirmBtn).toBeDisabled()

    await user.clear(textarea)
    await user.type(textarea, "  Missing receipt  ")
    expect(confirmBtn).toBeEnabled()

    await user.click(confirmBtn)
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onConfirm).toHaveBeenCalledWith("Missing receipt")
  })

  it("submits trimmed optional comment and clears draft after confirm", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction()}
        documentTitle="Contract A"
        documentReference="CNT-1"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={onConfirm}
      />
    )

    const textarea = screen.getByLabelText("Comment (optional)")
    await user.type(textarea, "  Looks good  ")
    await user.click(screen.getByRole("button", { name: "Approve" }))

    expect(onConfirm).toHaveBeenCalledWith("Looks good")
    expect(textarea).toHaveValue("")
  })

  it("hides comment textarea and passes undefined when allowComment is false", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction({
          uiMeta: {
            requireComment: false,
            allowComment: false,
          },
        })}
        documentTitle="Contract B"
        documentReference="CNT-2"
        isSubmitting={false}
        onOpenChange={vi.fn()}
        onConfirm={onConfirm}
      />
    )

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Approve" }))
    expect(onConfirm).toHaveBeenCalledWith(undefined)
  })

  it("disables Cancel and Confirm buttons and prevents dismissal while submitting", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction()}
        documentTitle="Contract C"
        documentReference="CNT-3"
        isSubmitting
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    const cancelBtn = screen.getByRole("button", { name: "Cancel" })
    const confirmBtn = screen.getByRole("button", { name: /Approve/i })
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument()
    expect(cancelBtn).toBeDisabled()
    expect(confirmBtn).toBeDisabled()

    await user.click(cancelBtn)
    await user.click(confirmBtn)
    await user.click(screen.getByRole("button", { name: "Close" }))
    await user.keyboard("{Escape}")

    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("clears comment draft and invokes onOpenChange(false) when Cancel is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <ApprovalActionConfirmModal
        open
        action={createAction()}
        documentTitle="Contract D"
        documentReference="CNT-4"
        isSubmitting={false}
        onOpenChange={onOpenChange}
        onConfirm={vi.fn()}
      />
    )

    const textarea = screen.getByLabelText("Comment (optional)")
    await user.type(textarea, "Draft note")
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(textarea).toHaveValue("")
  })
})

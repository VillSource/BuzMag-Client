// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  OrgDeleteDialog,
  OrgDetailRow,
} from "@/components/organization/shared/org-detail-primitives"

describe("OrgDeleteDialog", () => {
  afterEach(cleanup)

  it("renders title, target name, description and invokes confirm", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <OrgDeleteDialog
        open
        title="Delete unit"
        targetName="Engineering"
        description="will be permanently removed."
        confirmLabel="Remove"
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    expect(screen.getByText("Delete unit")).toBeInTheDocument()
    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.getByText(/will be permanently removed\./)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("disables Cancel and Confirm buttons and blocks dismissal while pending", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <OrgDeleteDialog
        open
        title="Delete unit"
        targetName="Engineering"
        description="will be removed."
        isPending
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Delete/i })).toBeDisabled()

    await user.keyboard("{Escape}")
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("does not render content when closed", () => {
    render(
      <OrgDeleteDialog
        open={false}
        title="Delete unit"
        targetName="Engineering"
        description="will be removed."
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.queryByText("Delete unit")).not.toBeInTheDocument()
  })
})

describe("OrgDetailRow", () => {
  afterEach(cleanup)

  it("renders label and value, falling back to em-dash for null/undefined", () => {
    render(
      <>
        <OrgDetailRow label="Code" value="ENG-01" />
        <OrgDetailRow label="Null Field" value={null} />
        <OrgDetailRow label="Undef Field" value={undefined} />
      </>
    )

    expect(screen.getByText("Code")).toBeInTheDocument()
    expect(screen.getByText("ENG-01")).toBeInTheDocument()
    expect(screen.getAllByText("—")).toHaveLength(2)
  })
})

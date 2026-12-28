// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import { LeaveEntitlementRulesEditor } from "@/components/people/leave/setup/leave-entitlement-rules-editor"

function createPolicy(rules: LeavePolicyDto["entitlementRules"] = []): LeavePolicyDto {
  return {
    refId: "pol-1",
    code: "POL",
    name: "Standard Policy",
    entitlementRules: rules,
  } as LeavePolicyDto
}

describe("LeaveEntitlementRulesEditor", () => {
  afterEach(() => {
    cleanup()
  })

  it("shows empty message when no rules exist and adds a new tier on click", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <LeaveEntitlementRulesEditor policy={createPolicy([])} isSaving={false} onSave={onSave} />
    )

    expect(screen.getByText(/No tenure tiers yet/i)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /add tier/i }))
    expect(screen.getAllByRole("spinbutton")).toHaveLength(3)

    await user.click(screen.getByRole("button", { name: /save rules/i }))
    expect(onSave).toHaveBeenCalledWith([
      { minTenureMonths: 0, maxTenureMonths: null, entitlementUnits: 6 },
    ])
  })

  it("edits and removes existing tenure tiers before saving", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <LeaveEntitlementRulesEditor
        policy={createPolicy([
          { minTenureMonths: 0, maxTenureMonths: 12, entitlementUnits: 6 },
          { minTenureMonths: 12, maxTenureMonths: null, entitlementUnits: 12 },
        ])}
        isSaving={false}
        onSave={onSave}
      />
    )

    const spinbuttons = screen.getAllByRole("spinbutton")
    await user.clear(spinbuttons[2])
    await user.type(spinbuttons[2], "8.5")

    // Remove the second row
    const allButtons = screen.getAllByRole("button")
    const removeButtons = allButtons.filter(
      (b) => !b.textContent?.includes("Add Tier") && !b.textContent?.includes("Save Rules")
    )
    await user.click(removeButtons[1])

    await user.click(screen.getByRole("button", { name: /save rules/i }))
    expect(onSave).toHaveBeenCalledWith([
      { minTenureMonths: 0, maxTenureMonths: 12, entitlementUnits: 8.5 },
    ])
  })

  it("disables Save Rules button when isSaving is true", () => {
    render(<LeaveEntitlementRulesEditor policy={createPolicy([])} isSaving onSave={vi.fn()} />)
    expect(screen.getByRole("button", { name: /save rules/i })).toBeDisabled()
  })
})

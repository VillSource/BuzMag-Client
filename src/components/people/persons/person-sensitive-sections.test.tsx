// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { EmergencyContactDto } from "@/api/generated/types/EmergencyContactDto"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import {
  DemographicsSection,
  EmergencyContactsSection,
  IdentificationsSection,
  SensitivePrivacyGate,
} from "@/components/people/persons/person-sensitive-sections"

describe("person-sensitive-sections", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("triggers onReveal from SensitivePrivacyGate", async () => {
    const user = userEvent.setup()
    const onReveal = vi.fn()
    render(<SensitivePrivacyGate onReveal={onReveal} />)

    expect(screen.getByText("PDPA-Protected Sensitive Profile")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /reveal sensitive profile/i }))
    expect(onReveal).toHaveBeenCalledTimes(1)
  })

  it("renders em-dashes when DemographicsSection profile is null and fires onEdit", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    render(<DemographicsSection profile={null} onEdit={onEdit} />)

    expect(screen.getAllByText("—")).toHaveLength(6)
    await user.click(screen.getByRole("button", { name: /edit/i }))
    expect(onEdit).toHaveBeenCalledTimes(1)
  })

  it("handles empty and populated IdentificationsSection actions", async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const doc = {
      referenceId: "id-1",
      identificationType: "Passport",
      issuingCountryCode: "TH",
      documentNumber: "AA12345",
      expiryDate: "2030-01-01T00:00:00Z",
      isPrimary: true,
    } as PersonIdentificationDto

    const { rerender } = render(
      <IdentificationsSection items={[]} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete} />
    )
    expect(screen.getByText("No identification documents recorded.")).toBeInTheDocument()

    rerender(
      <IdentificationsSection items={[doc]} onAdd={onAdd} onEdit={onEdit} onDelete={onDelete} />
    )
    expect(screen.getByText("Primary")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit identification" }))
    expect(onEdit).toHaveBeenCalledWith(doc)
    await user.click(screen.getByRole("button", { name: "Remove identification" }))
    expect(onDelete).toHaveBeenCalledWith(doc)
  })

  it("handles empty and populated EmergencyContactsSection actions", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const ec = {
      referenceId: "ec-1",
      contactName: "Bob",
      relationship: "Spouse",
      primaryPhone: "081-111",
      secondaryPhone: "082-222",
      priorityOrder: 1,
    } as EmergencyContactDto

    const { rerender } = render(
      <EmergencyContactsSection items={[]} onAdd={vi.fn()} onEdit={onEdit} onDelete={onDelete} />
    )
    expect(screen.getByText("No emergency contacts recorded.")).toBeInTheDocument()

    rerender(
      <EmergencyContactsSection items={[ec]} onAdd={vi.fn()} onEdit={onEdit} onDelete={onDelete} />
    )
    expect(screen.getByText("#1")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit emergency contact" }))
    expect(onEdit).toHaveBeenCalledWith(ec)
    await user.click(screen.getByRole("button", { name: "Remove emergency contact" }))
    expect(onDelete).toHaveBeenCalledWith(ec)
  })
})

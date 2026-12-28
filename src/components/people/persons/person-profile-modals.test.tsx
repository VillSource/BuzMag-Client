// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PersonDetailDto } from "@/api/generated/types/PersonDetailDto"
import {
  PersonContactModal,
  PersonLegalNameModal,
} from "@/components/people/persons/person-profile-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

const person = {
  referenceId: "per-1",
  title: "Ms.",
  firstName: "Jane",
  lastName: "Doe",
  fullName: "Jane Doe",
  internationalTitle: "Ms.",
  internationalFirstName: "Jane",
  internationalLastName: "Doe",
  primaryWorkEmail: "jane@co.com",
  nickname: "Janey",
  workPhone: "02-111",
  avatarFileRefId: "av-1",
} as PersonDetailDto

describe("person-profile-modals", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  describe("PersonContactModal", () => {
    it("disables save when email is whitespace-only and submits trimmed payload", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn().mockResolvedValue(undefined)
      const onOpenChange = vi.fn()

      render(
        <PersonContactModal
          open
          person={person}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )

      const emailInput = screen.getByLabelText("Primary work email *")
      await user.clear(emailInput)
      await user.type(emailInput, "   ")
      expect(screen.getByRole("button", { name: "Save contact" })).toBeDisabled()

      await user.clear(emailInput)
      await user.type(emailInput, "new@co.com")
      await user.type(screen.getByLabelText("Change reason"), "   ")
      await user.click(screen.getByRole("button", { name: "Save contact" }))

      expect(onSave).toHaveBeenCalledWith("per-1", {
        primaryWorkEmail: "new@co.com",
        nickname: "Janey",
        workPhone: "02-111",
        avatarFileRefId: "av-1",
        reason: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  describe("PersonLegalNameModal", () => {
    it("returns null when person is null and submits name change slice", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn().mockResolvedValue(undefined)
      const onOpenChange = vi.fn()

      const { container, rerender } = render(
        <PersonLegalNameModal
          open
          person={null}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )
      expect(container).toBeEmptyDOMElement()

      rerender(
        <PersonLegalNameModal
          open
          person={person}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )

      await user.click(screen.getByRole("button", { name: "Record name change" }))
      expect(onSave).toHaveBeenCalledWith(
        "per-1",
        expect.objectContaining({
          title: "Ms.",
          firstName: "Jane",
          lastName: "Doe",
          reason: null,
        })
      )
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})

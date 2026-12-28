// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PersonIdentificationDto } from "@/api/generated/types/PersonIdentificationDto"
import type { PersonSensitiveProfileDto } from "@/api/generated/types/PersonSensitiveProfileDto"
import {
  PersonDemographicsModal,
  PersonIdentificationModal,
} from "@/components/people/persons/person-sensitive-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleGenderOptions: () => ({ options: [] }),
  usePeopleIdentificationTypeOptions: () => ({
    options: [
      {
        value: "NationalId",
        label: "National ID",
        description: null,
        disable: false,
        metadata: {},
      },
    ],
  }),
}))

describe("person-sensitive-modals", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  describe("PersonDemographicsModal", () => {
    it("returns null when closed and normalizes blank fields to null on save", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn().mockResolvedValue(undefined)
      const onOpenChange = vi.fn()

      const { container, rerender } = render(
        <PersonDemographicsModal
          open={false}
          profile={null}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )
      expect(container).toBeEmptyDOMElement()

      rerender(
        <PersonDemographicsModal
          open
          profile={{ nationalityCode: "th" } as PersonSensitiveProfileDto}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )

      await user.click(screen.getByRole("button", { name: "Save sensitive profile" }))
      expect(onSave).toHaveBeenCalledWith({
        dateOfBirth: null,
        gender: null,
        nationalityCode: "TH",
        personalEmail: null,
        mobilePhone: null,
        currentAddress: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  describe("PersonIdentificationModal", () => {
    it("disables save when document number is whitespace-only and uppercases country", async () => {
      const user = userEvent.setup()
      const onSave = vi.fn().mockResolvedValue(undefined)
      const onOpenChange = vi.fn()

      render(
        <PersonIdentificationModal
          open
          item={null}
          isPending={false}
          onOpenChange={onOpenChange}
          onSave={onSave}
        />
      )

      const saveBtn = screen.getByRole("button", { name: "Save document" })
      expect(saveBtn).toBeDisabled()

      const textboxes = screen.getAllByRole("textbox")
      // issuing country = textboxes[0], docNo = textboxes[1]
      await user.clear(textboxes[0])
      await user.type(textboxes[0], "us")
      await user.type(textboxes[1], "   ")
      expect(saveBtn).toBeDisabled()

      await user.clear(textboxes[1])
      await user.type(textboxes[1], "  P123456  ")
      await user.click(saveBtn)

      expect(onSave).toHaveBeenCalledWith({
        identificationRefId: null,
        identificationType: "NationalId",
        issuingCountryCode: "US",
        documentNumber: "P123456",
        issuedDate: null,
        expiryDate: null,
        isPrimary: false,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })

    it("prefills editing identification document", () => {
      render(
        <PersonIdentificationModal
          open
          item={
            {
              referenceId: "id-1",
              identificationType: "NationalId",
              issuingCountryCode: "TH",
              documentNumber: "1100112233445",
              issuedDate: null,
              expiryDate: null,
              isPrimary: true,
            } as PersonIdentificationDto
          }
          isPending={false}
          onOpenChange={vi.fn()}
          onSave={vi.fn()}
        />
      )
      expect(screen.getByText("Edit identification")).toBeInTheDocument()
      expect(screen.getByDisplayValue("1100112233445")).toBeInTheDocument()
    })
  })
})

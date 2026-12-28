// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PersonCreateModal } from "@/components/people/persons/person-create-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleGenderOptions: () => ({ options: [] }),
}))

describe("PersonCreateModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("returns null when closed", () => {
    const { container } = render(
      <PersonCreateModal open={false} isPending={false} onOpenChange={vi.fn()} onCreate={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("keeps Create person disabled with empty/whitespace required fields and uppercases nationality", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <PersonCreateModal open isPending={false} onOpenChange={onOpenChange} onCreate={onCreate} />
    )

    const submitBtn = screen.getByRole("button", { name: "Create person" })
    expect(submitBtn).toBeDisabled()

    await user.type(screen.getByLabelText("Local first name *"), "  Somchai  ")
    await user.type(screen.getByLabelText("Local last name *"), "  Jaidee  ")
    await user.type(screen.getByLabelText("Intl. first name *"), "Somchai")
    await user.type(screen.getByLabelText("Intl. last name *"), "Jaidee")
    await user.type(screen.getByLabelText("Primary work email *"), "   ")
    expect(submitBtn).toBeDisabled()

    await user.clear(screen.getByLabelText("Primary work email *"))
    await user.type(screen.getByLabelText("Primary work email *"), "somchai@co.com")
    await user.type(screen.getByLabelText("Nationality (ISO)"), "th")
    expect(submitBtn).toBeEnabled()

    await user.click(submitBtn)
    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: "Somchai",
        lastName: "Jaidee",
        primaryWorkEmail: "somchai@co.com",
        nationalityCode: "TH",
        nickname: null,
      })
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})

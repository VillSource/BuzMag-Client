// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PersonCreateFields,
  type CreatePersonFormState,
} from "@/components/people/persons/person-create-fields"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleGenderOptions: () => ({
    options: [{ value: "F", label: "Female", description: null, disable: false, metadata: {} }],
  }),
}))

const formState: CreatePersonFormState = {
  title: "Ms.",
  firstName: "Jane",
  middleName: "",
  lastName: "Doe",
  internationalTitle: "Ms.",
  internationalFirstName: "Jane",
  internationalMiddleName: "",
  internationalLastName: "Doe",
  nickname: "",
  primaryWorkEmail: "jane@co.com",
  workPhone: "",
  mobilePhone: "",
  personalEmail: "",
  dateOfBirth: "",
  gender: "",
  nationalityCode: "TH",
  rawAddress: "",
}

describe("PersonCreateFields", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders local/international name, contact, and bio fields and forwards changes", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<PersonCreateFields form={formState} onChange={onChange} />)

    expect(screen.getByLabelText("Local title *")).toHaveValue("Ms.")
    expect(screen.getByLabelText("Nationality (ISO)")).toHaveAttribute("maxLength", "3")

    await user.type(screen.getByLabelText("Nickname"), "J")
    expect(onChange).toHaveBeenCalledWith("nickname", "J")

    await user.type(screen.getByLabelText("Mobile phone"), "081")
    expect(onChange).toHaveBeenCalledWith("mobilePhone", "0")
  })
})

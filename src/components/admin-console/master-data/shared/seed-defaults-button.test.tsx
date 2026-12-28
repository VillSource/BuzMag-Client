// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { SeedDefaultsButton } from "./seed-defaults-button"

const mockMutate = vi.fn()
const mockUseMasterDataSeed = vi.fn(() => ({
  isPending: false,
  mutate: mockMutate,
}))

vi.mock("@/hooks/use-master-data-seed", () => ({
  useMasterDataSeed: () => mockUseMasterDataSeed(),
}))

beforeEach(() => {
  mockMutate.mockReset()
  mockUseMasterDataSeed.mockReturnValue({
    isPending: false,
    mutate: mockMutate,
  })
})

afterEach(() => {
  cleanup()
})

describe("SeedDefaultsButton", () => {
  it("opens confirmation dialog and calls mutate when confirmed", async () => {
    const user = userEvent.setup()
    mockMutate.mockImplementation((_arg: unknown, opts?: { onSettled?: () => void }) => {
      opts?.onSettled?.()
    })

    render(<SeedDefaultsButton />)

    await user.click(screen.getByRole("button", { name: "Seed Defaults" }))
    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByText("Seed default master data?")).toBeInTheDocument()

    const buttons = screen.getAllByRole("button", { name: "Seed Defaults" })
    const confirmButton = buttons[buttons.length - 1]
    await user.click(confirmButton)

    expect(mockMutate).toHaveBeenCalledTimes(1)
  })

  it("closes confirmation dialog on cancel without mutating", async () => {
    const user = userEvent.setup()
    render(<SeedDefaultsButton />)

    await user.click(screen.getByRole("button", { name: "Seed Defaults" }))
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(mockMutate).not.toHaveBeenCalled()
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("disables trigger button while seed mutation is pending", () => {
    mockUseMasterDataSeed.mockReturnValue({
      isPending: true,
      mutate: mockMutate,
    })

    render(<SeedDefaultsButton />)
    expect(screen.getByRole("button", { name: /Seed Defaults/i })).toBeDisabled()
  })
})

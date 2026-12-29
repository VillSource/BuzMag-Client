// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it } from "vitest"
import { LanguageSelector } from "@/components/shell/language-selector"
import i18n from "@/lib/i18n"

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage("en")
  localStorage.removeItem("buzmag-language")
})

describe("language selection", () => {
  it("switches translations and persists the selected language", async () => {
    const user = userEvent.setup()
    render(<LanguageSelector />)
    await user.click(screen.getByRole("button", { name: "ไทย" }))
    expect(await screen.findByRole("group", { name: "เลือกภาษา" })).toBeInTheDocument()
    expect(localStorage.getItem("buzmag-language")).toBe("th")
    expect(document.documentElement.lang).toBe("th")
    await user.click(screen.getByRole("button", { name: "English" }))
    expect(await screen.findByRole("group", { name: "Select language" })).toBeInTheDocument()
    expect(localStorage.getItem("buzmag-language")).toBe("en")
  })

  it("syncs the language when another tab changes the preference", async () => {
    render(<LanguageSelector />)
    window.dispatchEvent(new StorageEvent("storage", { key: "buzmag-language", newValue: "th" }))
    expect(await screen.findByRole("group", { name: "เลือกภาษา" })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe("th")
  })
})

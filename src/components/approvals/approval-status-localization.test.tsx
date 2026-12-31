// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it } from "vitest"
import { DocumentStatus } from "./approval-row"
import i18n from "@/lib/i18n"

afterEach(async () => {
  cleanup()
  await i18n.changeLanguage("en")
})

it("translates document status labels", async () => {
  await i18n.changeLanguage("th")
  render(<DocumentStatus status="InReview" />)
  expect(screen.getByText("อยู่ระหว่างพิจารณา")).toBeInTheDocument()
})

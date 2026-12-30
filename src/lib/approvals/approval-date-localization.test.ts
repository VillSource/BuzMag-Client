// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest"
import i18n from "@/lib/i18n"
import { formatApprovalTimestamp } from "@/lib/approvals/approval-snapshot-parsers"

afterEach(async () => {
  await i18n.changeLanguage("en")
})

it("formats Thai approval dates with Gregorian years", async () => {
  await i18n.changeLanguage("th")
  const formatted = formatApprovalTimestamp("2026-12-29T12:00:00Z")
  expect(formatted).toContain("2026")
  expect(formatted).not.toContain("2569")
})

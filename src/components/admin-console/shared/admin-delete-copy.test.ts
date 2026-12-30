import { describe, expect, it } from "vitest"
import {
  translateDeleteAction,
  translateDeleteDescription,
} from "@/components/admin-console/shared/admin-delete-copy"
import i18n from "@/lib/i18n"

describe("delete confirmation translations", () => {
  it("translates known application copy without changing unknown content", () => {
    const thai = i18n.getFixedT("th")
    expect(translateDeleteDescription(thai, "will be permanently deleted.")).toBe("จะถูกลบอย่างถาวร")
    expect(translateDeleteAction(thai, "Delete user")).toBe("ลบผู้ใช้")
    expect(translateDeleteDescription(thai, "Custom server message")).toBe("Custom server message")
    expect(translateDeleteAction(thai, "Custom action")).toBe("Custom action")
  })
})

import { describe, expect, it } from "vitest"
import { BoxIcon, MessageSquareIcon, UsersIcon } from "lucide-react"
import type { IconName } from "@/adapters/types"
import { AppIcon } from "@/lib/icon-registry"

describe("AppIcon (black-box)", () => {
  it("renders mapped lucide icon for known names and forwards className", () => {
    const msgEl = AppIcon({ name: "message-square", className: "size-4 text-muted" })
    expect(msgEl.type).toBe(MessageSquareIcon)
    expect(msgEl.props.className).toBe("size-4 text-muted")

    const usersEl = AppIcon({ name: "users" })
    expect(usersEl.type).toBe(UsersIcon)
    expect(usersEl.props.className).toBeUndefined()
  })

  it("falls back to BoxIcon when name is omitted or unknown at runtime", () => {
    expect(AppIcon({}).type).toBe(BoxIcon)
    expect(AppIcon({ name: undefined }).type).toBe(BoxIcon)
    expect(AppIcon({ name: "non-existent" as IconName }).type).toBe(BoxIcon)
  })
})

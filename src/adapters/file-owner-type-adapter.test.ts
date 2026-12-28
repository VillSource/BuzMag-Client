import { describe, expect, it } from "vitest"
import {
  STATIC_FILE_OWNER_TYPES,
  StaticFileOwnerTypeAdapter,
} from "@/adapters/file-owner-type-adapter"

const VALID_ICON_KEYS = new Set(["hard-drive", "message-square", "user-circle", "folder"])

describe("adapters/file-owner-type-adapter", () => {
  it("defines unique non-empty ownerTypes with valid icons and metadata", () => {
    expect(STATIC_FILE_OWNER_TYPES.length).toBeGreaterThan(0)
    const seen = new Set<string>()

    for (const resource of STATIC_FILE_OWNER_TYPES) {
      expect(resource.ownerType.trim().length).toBeGreaterThan(0)
      expect(seen.has(resource.ownerType)).toBe(false)
      seen.add(resource.ownerType)
      expect(resource.label.trim().length).toBeGreaterThan(0)
      expect(resource.description.trim().length).toBeGreaterThan(0)
      expect(VALID_ICON_KEYS.has(resource.icon)).toBe(true)
      expect(typeof resource.allowUpload).toBe("boolean")
      expect(typeof resource.isReadOnly).toBe("boolean")
      if (resource.isReadOnly) {
        expect(resource.allowUpload).toBe(false)
      }
    }
  })

  it("returns deep clones so caller mutations do not corrupt subsequent calls", async () => {
    const adapter = new StaticFileOwnerTypeAdapter()
    const first = await adapter.getOwnerTypes()

    expect(first).toHaveLength(STATIC_FILE_OWNER_TYPES.length)
    first[0].label = "MUTATED"
    first.push({
      ownerType: "Injected",
      label: "Injected",
      description: "Should not persist",
      icon: "folder",
      allowUpload: false,
      isReadOnly: true,
      defaultVisibility: "Private",
    })

    const second = await adapter.getOwnerTypes()
    expect(second).toHaveLength(STATIC_FILE_OWNER_TYPES.length)
    expect(second[0].label).not.toBe("MUTATED")
  })
})

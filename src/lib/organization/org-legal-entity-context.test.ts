import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  ORG_LE_STORAGE_KEY,
  readInitialLegalEntity,
  resolveRequiredLegalEntityRefId,
} from "@/lib/organization/org-legal-entity-context"

describe("org-legal-entity-context pure helpers (black-box)", () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
  })

  it("readInitialLegalEntity reads from sessionStorage and falls back to all", () => {
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => (key === ORG_LE_STORAGE_KEY ? "le-1" : null),
      },
    })
    expect(readInitialLegalEntity()).toBe("le-1")

    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: () => null,
      },
    })
    expect(readInitialLegalEntity()).toBe("all")

    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: () => {
          throw new Error("storage blocked")
        },
      },
    })
    expect(readInitialLegalEntity()).toBe("all")
  })

  it("resolveRequiredLegalEntityRefId keeps valid non-all selection or falls back to first option", () => {
    const options = [
      { value: "le-1", label: "HQ", description: null, disable: false, metadata: {} },
      { value: "le-2", label: "Branch", description: null, disable: false, metadata: {} },
    ]
    expect(resolveRequiredLegalEntityRefId("le-2", options)).toBe("le-2")
    expect(resolveRequiredLegalEntityRefId("all", options)).toBe("le-1")
    expect(resolveRequiredLegalEntityRefId("missing", options)).toBe("le-1")
    expect(resolveRequiredLegalEntityRefId("", options)).toBe("le-1")
    expect(resolveRequiredLegalEntityRefId("le-1", [])).toBe("")
  })
})

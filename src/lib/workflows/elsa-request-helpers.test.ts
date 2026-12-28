import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  asElsaOptions,
  asElsaRequest,
  triggerJsonDownload,
} from "@/lib/workflows/elsa-request-helpers"

describe("elsa-request-helpers (black-box)", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("asElsaRequest and asElsaOptions preserve payload identity", () => {
    const req = { page: 1 }
    const opts = { path: { id: "1" }, query: { limit: 10 } }
    expect(asElsaRequest(req)).toBe(req)
    expect(asElsaOptions(opts)).toBe(opts)
  })

  it("triggerJsonDownload creates blob URL, clicks temporary anchor, removes it, and revokes URL", () => {
    const createObjectURL = vi.fn(() => "blob:mock-url")
    const revokeObjectURL = vi.fn()
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL })

    const click = vi.fn()
    const remove = vi.fn()
    const anchor = { href: "", download: "", click, remove }
    const appendChild = vi.fn()
    vi.stubGlobal("document", {
      createElement: vi.fn(() => anchor),
      body: { appendChild },
    })

    triggerJsonDownload("flow.json", { hello: "world" })
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(anchor.href).toBe("blob:mock-url")
    expect(anchor.download).toBe("flow.json")
    expect(appendChild).toHaveBeenCalledWith(anchor)
    expect(click).toHaveBeenCalledTimes(1)
    expect(remove).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url")
  })
})

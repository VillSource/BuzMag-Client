import { describe, expect, it } from "vitest"
import { buildMockErpProfile } from "@/lib/profile/profile-mock-data"

describe("buildMockErpProfile (black-box)", () => {
  it("uses trimmed overrides when provided", () => {
    const data = buildMockErpProfile({
      legalEntityName: "  Acme Global  ",
      roleLabel: "  Finance Lead  ",
    })
    expect(data.employment.legalEntity).toBe("Acme Global")
    expect(data.employment.jobTitle).toBe("Finance Lead")
  })

  it("falls back to default legalEntity and jobTitle when nullish or blank", () => {
    const data = buildMockErpProfile({ legalEntityName: "   ", roleLabel: null })
    expect(data.employment.legalEntity).toBe("Northwind Retail HQ")
    expect(data.employment.jobTitle).toBe("Operations Director")
    expect(data.snapshot.leaveBalanceDays).toBeGreaterThan(0)
    expect(data.emergencyContact.name.length).toBeGreaterThan(0)
  })
})

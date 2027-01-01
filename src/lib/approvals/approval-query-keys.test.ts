import { it, expect } from "vitest"
import { approvalQueryKeys as keys } from "./approval-query-keys"

it("isolates document data and counts by tenant and user", () => {
  const owner = { tenantId: "t1", userId: "u1" }
  expect(keys.document(owner, "doc")).toEqual([...keys.scope(owner), "document", "doc"])
  expect(keys.document(owner, "doc")).not.toEqual(keys.document({ ...owner, userId: "u2" }, "doc"))
  expect(keys.counts(owner)).not.toEqual(keys.counts({ ...owner, tenantId: "t2" }))
})

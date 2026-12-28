import { describe, expect, it } from "vitest"
import {
  buildGetInputExpression,
  buildLocalElsaTypings,
  escapeJsStringLiteral,
  parseGetInputExpression,
} from "@/lib/workflows/elsa-js-typings"

describe("elsa-js-typings (black-box)", () => {
  it("escapes and round-trips getInput expressions with quotes and backslashes", () => {
    expect(escapeJsStringLiteral(String.raw`a'b\c`)).toBe(String.raw`a\'b\\c`)
    const expr = buildGetInputExpression("user's\\name")
    expect(parseGetInputExpression(expr)).toBe("user's\\name")
    expect(parseGetInputExpression('getInput("orderId")')).toBe("orderId")
    expect(parseGetInputExpression("getVariable('x')")).toBeNull()
  })

  it("buildLocalElsaTypings maps CLR types, array types, non-identifier keys, and unions", () => {
    const dts = buildLocalElsaTypings({
      variables: [
        { name: "total", typeName: "System.Decimal" },
        { name: "tags", typeName: "System.String[]" },
        { name: "  ", typeName: "String" },
      ],
      workflowInputs: [{ name: "order-id", type: "System.Guid", description: "Closes */ safely" }],
      workflowOutputs: [{ name: "isValid", type: "System.Boolean" }],
    })
    expect(dts).toContain("total: number;")
    expect(dts).toContain("tags: string[];")
    expect(dts).toContain("'order-id': string;")
    expect(dts).toContain("Closes * / safely")
    expect(dts).toContain("isValid: boolean;")
    expect(dts).toContain("declare function getVariable(name: 'total'): number;")
    expect(dts).toContain("declare function getInput(name: 'order-id'): string;")
    expect(dts).toContain("setOutput(name: 'isValid' | (string & {}), value: any): void;")
  })
})

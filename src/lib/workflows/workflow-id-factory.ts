import { elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1 } from "@/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1"
import { parseWorkflowDefinitionModel } from "@/lib/workflows/elsa-api-parsers"
import { asElsaOptions } from "@/lib/workflows/elsa-request-helpers"

const ALPHANUMERIC_CHARS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const RANDOM_LENGTH = 11
const WORKFLOW_ID_PATTERN = /^wf-[a-zA-Z0-9]{11}$/

export function generateWorkflowId(): string {
  const bytes = new Uint8Array(RANDOM_LENGTH)
  crypto.getRandomValues(bytes)
  let suffix = ""
  for (const byte of bytes) {
    suffix += ALPHANUMERIC_CHARS[byte % ALPHANUMERIC_CHARS.length]
  }
  return `wf-${suffix}`
}

export function isValidWorkflowId(id: string): boolean {
  return WORKFLOW_ID_PATTERN.test(id)
}

function getHttpStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null
  const record = error as Record<string, unknown>
  if (typeof record.status === "number") return record.status
  if (typeof record.statusCode === "number") return record.statusCode
  const response = record.response
  if (typeof response === "object" && response !== null) {
    const resStatus = (response as Record<string, unknown>).status
    if (typeof resStatus === "number") return resStatus
  }
  return null
}

/**
 * Checks whether a candidate workflow definitionId is unused via the Elsa API.
 * Returns `true` when the API returns 404 or an empty/204 payload.
 */
export async function isWorkflowIdAvailable(
  definitionId: string,
  signal?: AbortSignal
): Promise<boolean> {
  try {
    const raw =
      await elsaWorkflowsApiEndpointsWorkflowDefinitionsGetByDefinitionIdGetByDefinitionId1(
        asElsaOptions({
          path: { definitionId },
          query: { versionOptions: "Latest" },
          signal,
        })
      ).unwrap()
    return parseWorkflowDefinitionModel(raw) === null
  } catch (error) {
    if (getHttpStatus(error) === 404) {
      return true
    }
    throw error
  }
}

async function findAvailableId(
  remaining: number,
  signal?: AbortSignal
): Promise<string> {
  if (remaining <= 0) {
    throw new Error(
      "Could not generate a unique workflow ID after multiple attempts."
    )
  }
  const candidate = generateWorkflowId()
  if (await isWorkflowIdAvailable(candidate, signal)) {
    return candidate
  }
  return findAvailableId(remaining - 1, signal)
}

export function generateUniqueWorkflowId(options?: {
  maxAttempts?: number
  signal?: AbortSignal
}): Promise<string> {
  return findAvailableId(options?.maxAttempts ?? 5, options?.signal)
}

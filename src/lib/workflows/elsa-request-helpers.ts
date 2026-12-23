import type { Request as ElsaCollidedRequest } from "@/api/generated/types/Request"

export interface ElsaRuntimeOptions {
  path?: Record<string, unknown>
  query?: Record<string, unknown>
  body?: unknown
  headers?: Record<string, string>
  parseAs?: "json" | "text" | "blob" | "arrayBuffer" | "stream"
  signal?: AbortSignal
}

/**
 * Adapts typed Elsa query/route/body records to Kubb's FastEndpoints-collided
 * `Request` parameter without using `any` or editing `src/api/generated/**`.
 */
export function asElsaRequest(
  payload: Record<string, unknown>
): ElsaCollidedRequest {
  return payload as unknown as ElsaCollidedRequest
}

/**
 * Adapts path/query/body config for FastEndpoints generated client functions
 * whose OpenAPI spec omitted explicit `parameters` declarations.
 */
export function asElsaOptions<TOptions>(
  options: ElsaRuntimeOptions
): TOptions {
  return options as unknown as TOptions
}

export function triggerJsonDownload(filename: string, data: unknown) {
  const json = typeof data === "string" ? data : JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

import {
  type ClientInstance,
  createClient as createKubbClient,
  type RequestConfig,
} from "@/api/generated/.kubb/client"
import { getAccessToken, oidcConfig } from "@/lib/auth"

export * from "@/api/generated/.kubb/client"

export function stripTrailingSlashes(value: string): string {
  let end = value.length
  while (end > 0 && value[end - 1] === "/") {
    end -= 1
  }
  return value.slice(0, end)
}

export const API_BASE_URL = stripTrailingSlashes(
  import.meta.env.VITE_API_BASE_URL || oidcConfig.authority
)

async function resolveBearerToken(): Promise<string | undefined> {
  const token = await getAccessToken()
  return token ?? undefined
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false
  }
  return (
    !(value instanceof FormData) &&
    !(value instanceof Blob) &&
    !(value instanceof URLSearchParams)
  )
}

function toRecordOrEmpty(value: unknown): Record<string, unknown> {
  return isPlainRecord(value) ? value : {}
}

function findMatchingKey(
  record: Record<string, unknown>,
  targetKey: string
): string | undefined {
  if (targetKey in record) {
    return targetKey
  }
  const lower = targetKey.toLowerCase()
  return Object.keys(record).find((key) => key.toLowerCase() === lower)
}

function extractElsaPathParams(
  urlTemplate: string,
  existingPath: Record<string, unknown>,
  bodyRecord: Record<string, unknown> | undefined
) {
  const nextPath: Record<string, unknown> = { ...existingPath }
  const consumedBodyKeys = new Set<string>()
  if (!bodyRecord) {
    return { nextPath, consumedBodyKeys }
  }

  for (const match of urlTemplate.matchAll(/\{([^{}]+)\}/g)) {
    const paramName = match[1]
    if (!paramName || nextPath[paramName] !== undefined) {
      continue
    }
    const bodyKey = findMatchingKey(bodyRecord, paramName)
    if (bodyKey !== undefined && bodyRecord[bodyKey] !== undefined) {
      nextPath[paramName] = bodyRecord[bodyKey]
      consumedBodyKeys.add(bodyKey)
    }
  }

  return { nextPath, consumedBodyKeys }
}

function buildMergedQuery(
  existingQuery: Record<string, unknown>,
  bodyRecord: Record<string, unknown> | undefined,
  consumedBodyKeys: Set<string>
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...existingQuery }
  if (!bodyRecord) {
    return merged
  }
  for (const [key, value] of Object.entries(bodyRecord)) {
    if (!consumedBodyKeys.has(key) && value !== undefined) {
      merged[key] = value
    }
  }
  return merged
}

function normalizeElsaContentType(
  contentType: RequestConfig["contentType"]
): RequestConfig["contentType"] {
  if (typeof contentType === "object" && contentType?.request === "*/*") {
    return { ...contentType, request: "application/json" }
  }
  return contentType
}

function isBodylessHttpMethod(method: string): boolean {
  return method === "GET" || method === "HEAD" || method === "DELETE"
}

function normalizeElsaRequestConfig<TBody>(
  requestConfig: RequestConfig<TBody>
): RequestConfig<unknown> {
  const url = requestConfig.url ?? ""
  if (!url.startsWith("/api/v1/elsa/")) {
    return requestConfig as RequestConfig<unknown>
  }

  const method = (requestConfig.method ?? "GET").toUpperCase()
  const existingPath = toRecordOrEmpty(requestConfig.path)
  const existingQuery = toRecordOrEmpty(requestConfig.query)
  const bodyRecord = isPlainRecord(requestConfig.body)
    ? requestConfig.body
    : undefined

  const { nextPath, consumedBodyKeys } = extractElsaPathParams(
    url,
    existingPath,
    bodyRecord
  )
  const validate = requestConfig.validate ?? false

  if (isBodylessHttpMethod(method)) {
    return {
      ...requestConfig,
      path: nextPath,
      query: buildMergedQuery(existingQuery, bodyRecord, consumedBodyKeys),
      body: undefined,
      validate,
    }
  }

  return {
    ...requestConfig,
    contentType: normalizeElsaContentType(requestConfig.contentType),
    path: nextPath,
    query: existingQuery,
    validate,
  }
}

function wrapClientWithElsaNormalizer(base: ClientInstance): ClientInstance {
  const callBase = (requestConfig: RequestConfig<unknown>) =>
    base(normalizeElsaRequestConfig(requestConfig) as never)
  const wrapped = callBase as unknown as ClientInstance

  const streamBase = (requestConfig: RequestConfig<unknown>) =>
    base.stream(normalizeElsaRequestConfig(requestConfig) as never)
  wrapped.stream = streamBase as unknown as ClientInstance["stream"]

  wrapped.getConfig = () => base.getConfig()
  wrapped.setConfig = (next) => base.setConfig(next)
  wrapped.getUrl = (requestConfig) =>
    base.getUrl(normalizeElsaRequestConfig(requestConfig))
  wrapped.createClient = (next) =>
    wrapClientWithElsaNormalizer(base.createClient(next))
  wrapped.extend = (next) => wrapClientWithElsaNormalizer(base.extend(next))
  Object.defineProperty(wrapped, "interceptors", {
    get: () => base.interceptors,
    enumerable: true,
  })
  return wrapped
}

const rawClient = createKubbClient({
  baseURL: API_BASE_URL,
  auth: resolveBearerToken,
})

export const client: ClientInstance = wrapClientWithElsaNormalizer(rawClient)

export const createClient: typeof createKubbClient = (config) =>
  client.extend(config)

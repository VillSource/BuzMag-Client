import { createClient as createKubbClient } from "@/api/generated/.kubb/client"
import { getAccessToken, oidcConfig } from "@/lib/auth"

export * from "@/api/generated/.kubb/client"

const DEFAULT_API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || oidcConfig.authority
).replace(/\/+$/, "")

async function resolveBearerToken(): Promise<string | undefined> {
  const token = await getAccessToken()
  return token ?? undefined
}

export const client = createKubbClient({
  baseURL: DEFAULT_API_BASE_URL,
  auth: resolveBearerToken,
})

export const createClient: typeof createKubbClient = (config) =>
  client.extend(config)

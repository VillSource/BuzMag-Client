import { mkdir, writeFile } from "node:fs/promises"
import http from "node:http"
import https from "node:https"
import path from "node:path"

const DEFAULT_OPENAPI_URL = "https://localhost:7030/openapi/v1.json"
const DEFAULT_OUTPUT_PATH = path.resolve(process.cwd(), "openapi/v1.json")
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"])

function isLocalUrl(url) {
  return LOCAL_HOSTS.has(url.hostname)
}

function requestText(targetUrl) {
  const url = new URL(targetUrl)
  const transport = url.protocol === "https:" ? https : http
  const options =
    url.protocol === "https:" && isLocalUrl(url)
      ? { rejectUnauthorized: false }
      : {}

  return new Promise((resolve, reject) => {
    const req = transport.get(url, options, (res) => {
      const status = res.statusCode ?? 0
      const chunks = []
      res.on("data", (chunk) => chunks.push(chunk))
      res.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8")
        if (status < 200 || status >= 300) {
          reject(new Error(`Request failed (${status}) for ${targetUrl}`))
          return
        }
        resolve(body)
      })
    })
    req.on("error", reject)
  })
}

const HTTP_METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "patch",
  "options",
  "head",
  "trace",
]

function normalizeOperationContentTypes(operation) {
  const content = operation?.requestBody?.content
  if (content && "*/*" in content && "application/json" in content) {
    delete content["*/*"]
  }
}

function normalizeOpenApiDocument(doc) {
  const paths = doc?.paths
  if (!paths || typeof paths !== "object") {
    return doc
  }
  for (const pathItem of Object.values(paths)) {
    if (!pathItem || typeof pathItem !== "object") {
      continue
    }
    for (const method of HTTP_METHODS) {
      normalizeOperationContentTypes(pathItem[method])
    }
  }
  return doc
}

async function main() {
  const sourceUrl =
    process.argv[2] || process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL
  const outputPath = process.argv[3]
    ? path.resolve(process.cwd(), process.argv[3])
    : DEFAULT_OUTPUT_PATH

  console.log(`Fetching OpenAPI document from ${sourceUrl}...`)
  const rawBody = await requestText(sourceUrl)
  const parsed = normalizeOpenApiDocument(JSON.parse(rawBody))

  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `${JSON.stringify(parsed, null, 2)}\n`, "utf8")

  const pathCount = Object.keys(parsed.paths ?? {}).length
  const schemaCount = Object.keys(parsed.components?.schemas ?? {}).length
  console.log(
    `Saved OpenAPI ${parsed.openapi ?? ""} spec to ${path.relative(process.cwd(), outputPath)} (${pathCount} paths, ${schemaCount} schemas).`
  )
}

await main()

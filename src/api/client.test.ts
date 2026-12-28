import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mockGetAccessToken = vi.hoisted(() => vi.fn<() => Promise<string | null>>())
const mockOidcAuthority = vi.hoisted(() => "https://auth.example.test/")

vi.mock("@/lib/auth", () => ({
  getAccessToken: mockGetAccessToken,
  oidcConfig: {
    authority: mockOidcAuthority,
  },
}))

import { API_BASE_URL, client, createClient, stripTrailingSlashes } from "@/api/client"

function createJsonResponse(body: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers)
  if (!headers.has("content-type")) {
    headers.set("content-type", "application/json")
  }
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers,
  })
}

function getCapturedRequest(fetchMock: ReturnType<typeof vi.fn>): Request {
  const firstArg = fetchMock.mock.calls[0]?.[0]
  expect(firstArg).toBeInstanceOf(Request)
  return firstArg as Request
}

describe("api/client", () => {
  const originalFetch = globalThis.fetch
  let fetchMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockGetAccessToken.mockReset()
    mockGetAccessToken.mockResolvedValue("test-access-token")
    fetchMock = vi.fn<typeof fetch>()
    globalThis.fetch = fetchMock as unknown as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  describe("stripTrailingSlashes", () => {
    it("strips a single trailing slash", () => {
      expect(stripTrailingSlashes("https://api.example.com/")).toBe("https://api.example.com")
    })

    it("strips multiple trailing slashes", () => {
      expect(stripTrailingSlashes("https://api.example.com/v1///")).toBe(
        "https://api.example.com/v1"
      )
    })

    it("returns empty string for empty input or only slashes", () => {
      expect(stripTrailingSlashes("")).toBe("")
      expect(stripTrailingSlashes("/")).toBe("")
      expect(stripTrailingSlashes("////")).toBe("")
    })

    it("preserves strings without trailing slashes and internal slashes", () => {
      expect(stripTrailingSlashes("https://api.example.com/v1/items")).toBe(
        "https://api.example.com/v1/items"
      )
    })
  })

  describe("API_BASE_URL", () => {
    it("does not end with a trailing slash", () => {
      expect(API_BASE_URL.endsWith("/")).toBe(false)
      expect(API_BASE_URL.length).toBeGreaterThan(0)
    })
  })

  describe("authentication header injection", () => {
    it("attaches Bearer authorization header when token is available", async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ ok: true }))

      const result = await client({
        method: "GET",
        url: "/api/v1/items",
        security: ["Bearer"],
      })

      const request = getCapturedRequest(fetchMock)
      expect(request.headers.get("authorization")).toBe("Bearer test-access-token")
      expect(result.data).toEqual({ ok: true })
    })

    it("omits Authorization header when getAccessToken returns null", async () => {
      mockGetAccessToken.mockResolvedValueOnce(null)
      fetchMock.mockResolvedValueOnce(createJsonResponse({ ok: true }))

      await client({
        method: "GET",
        url: "/api/v1/items",
        security: ["Bearer"],
      })

      const request = getCapturedRequest(fetchMock)
      expect(request.headers.get("authorization")).toBeNull()
    })

    it("propagates rejection when getAccessToken fails", async () => {
      mockGetAccessToken.mockRejectedValueOnce(new Error("token expired"))

      await expect(
        client({
          method: "GET",
          url: "/api/v1/items",
          security: ["Bearer"],
        })
      ).rejects.toThrow("token expired")
      expect(fetchMock).not.toHaveBeenCalled()
    })
  })

  describe("HTTP responses, error parsing, and edge cases", () => {
    it("handles 204 No Content response cleanly", async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

      const result = await client({
        method: "DELETE",
        url: "/api/v1/items/{id}",
        path: { id: "42" },
      })

      expect(result.response.status).toBe(204)
    })

    it("handles 401, 403, and 500 JSON error responses", async () => {
      for (const status of [401, 403, 500]) {
        fetchMock.mockResolvedValueOnce(createJsonResponse({ error: `HTTP ${status}` }, { status }))
      }

      const statuses = [401, 403, 500]
      const results = await Promise.allSettled(
        statuses.map((status) =>
          client({
            method: "GET",
            url: `/api/v1/fail-${status}`,
          })
        )
      )

      for (const [index, result] of results.entries()) {
        expect(result.status).toBe("rejected")
        if (result.status === "rejected") {
          expect(result.reason).toMatchObject({
            response: { status: statuses[index] },
          })
        }
      }
    })

    it("handles non-JSON plain text 500 error body", async () => {
      fetchMock.mockResolvedValueOnce(
        new Response("Internal Server Failure", {
          status: 500,
          headers: { "content-type": "text/plain" },
        })
      )

      await expect(
        client({
          method: "GET",
          url: "/api/v1/text-error",
        })
      ).rejects.toMatchObject({
        response: { status: 500 },
      })
    })

    it("propagates network failure rejections", async () => {
      fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"))

      await expect(
        client({
          method: "GET",
          url: "/api/v1/offline",
        })
      ).rejects.toThrow("Failed to fetch")
    })

    it("forwards custom headers alongside request", async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ ok: true }))

      await client({
        method: "GET",
        url: "/api/v1/custom-headers",
        headers: {
          "x-tenant-id": "northwind",
          "x-correlation-id": "corr-123",
        },
      })

      const request = getCapturedRequest(fetchMock)
      expect(request.headers.get("x-tenant-id")).toBe("northwind")
      expect(request.headers.get("x-correlation-id")).toBe("corr-123")
    })

    it("serializes query params while omitting null and undefined and supporting arrays", () => {
      const url = client.getUrl({
        method: "GET",
        url: "/api/v1/search",
        query: {
          q: "invoice",
          empty: undefined,
          missing: null,
          tag: ["a", "b"],
        },
      })

      const parsed = new URL(url)
      expect(parsed.searchParams.get("q")).toBe("invoice")
      expect(parsed.searchParams.has("empty")).toBe(false)
      expect(parsed.searchParams.getAll("tag")).toEqual(["a", "b"])
    })

    it("passes an aborted AbortSignal through to fetch", async () => {
      const controller = new AbortController()
      controller.abort()
      fetchMock.mockRejectedValueOnce(new DOMException("The operation was aborted.", "AbortError"))

      await expect(
        client({
          method: "GET",
          url: "/api/v1/abort-me",
          options: { signal: controller.signal },
        })
      ).rejects.toThrow(/aborted/i)
    })

    it("preserves FormData body without coercing it into a plain object", async () => {
      const formData = new FormData()
      formData.append("file", new Blob(["hello"], { type: "text/plain" }), "a.txt")
      fetchMock.mockResolvedValueOnce(createJsonResponse({ uploaded: true }))

      await client({
        method: "POST",
        url: "/api/v1/files",
        body: formData,
      })

      const request = getCapturedRequest(fetchMock)
      expect(request.method).toBe("POST")
      expect(request.headers.get("content-type")).toContain("multipart/form-data")
    })
  })

  describe("Elsa request normalization", () => {
    it("extracts case-insensitive path params and moves remaining body keys to query on GET", () => {
      const url = client.getUrl({
        method: "GET",
        url: "/api/v1/elsa/workflows/{workflowId}/instances",
        body: {
          workflowid: "wf-123",
          page: 2,
          status: "Running",
          ignored: undefined,
        },
      })

      const parsed = new URL(url)
      expect(parsed.pathname).toBe("/api/v1/elsa/workflows/wf-123/instances")
      expect(parsed.searchParams.get("page")).toBe("2")
      expect(parsed.searchParams.get("status")).toBe("Running")
      expect(parsed.searchParams.has("workflowid")).toBe(false)
      expect(parsed.searchParams.has("ignored")).toBe(false)
    })

    it("does not overwrite existing path params with body values", () => {
      const url = client.getUrl({
        method: "GET",
        url: "/api/v1/elsa/workflows/{workflowId}",
        path: { workflowId: "explicit-id" },
        body: { workflowId: "body-id", includeDrafts: true },
      })

      const parsed = new URL(url)
      expect(parsed.pathname).toBe("/api/v1/elsa/workflows/explicit-id")
      expect(parsed.searchParams.get("workflowId")).toBe("body-id")
      expect(parsed.searchParams.get("includeDrafts")).toBe("true")
    })

    it("strips body on Elsa DELETE and HEAD requests", async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

      await client({
        method: "DELETE",
        url: "/api/v1/elsa/workflows/{id}",
        body: { id: "wf-9", force: true },
      })

      const request = getCapturedRequest(fetchMock)
      const parsed = new URL(request.url)
      expect(parsed.pathname).toBe("/api/v1/elsa/workflows/wf-9")
      expect(parsed.searchParams.get("force")).toBe("true")
      expect(request.body).toBeNull()
    })

    it("keeps body and normalizes */* request contentType to application/json on Elsa POST", async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ created: true }))

      await client({
        method: "POST",
        url: "/api/v1/elsa/workflows/{tenantId}/publish",
        contentType: { request: "*/*", response: "application/json" },
        body: { tenantId: "t-1", version: 3 },
      })

      const request = getCapturedRequest(fetchMock)
      expect(new URL(request.url).pathname).toBe("/api/v1/elsa/workflows/t-1/publish")
      expect(request.headers.get("content-type")).toBe("application/json")
      await expect(request.json()).resolves.toEqual({
        tenantId: "t-1",
        version: 3,
      })
    })

    it("does not treat FormData, Blob, URLSearchParams, or arrays as plain body records on Elsa URLs", async () => {
      const formData = new FormData()
      formData.append("name", "wf")
      fetchMock.mockResolvedValueOnce(createJsonResponse({ ok: true }))

      await client({
        method: "POST",
        url: "/api/v1/elsa/import",
        body: formData,
      })

      const formReq = getCapturedRequest(fetchMock)
      expect(formReq.headers.get("content-type")).toContain("multipart/form-data")

      const urlWithArrayBody = client.getUrl({
        method: "GET",
        url: "/api/v1/elsa/workflows",
        body: ["a", "b"],
      })
      expect(new URL(urlWithArrayBody).search).toBe("")

      const urlWithBlobBody = client.getUrl({
        method: "GET",
        url: "/api/v1/elsa/workflows",
        body: new Blob(["raw"]),
      })
      expect(new URL(urlWithBlobBody).search).toBe("")

      const urlWithParamsBody = client.getUrl({
        method: "GET",
        url: "/api/v1/elsa/workflows",
        body: new URLSearchParams({ a: "1" }),
      })
      expect(new URL(urlWithParamsBody).search).toBe("")
    })

    it("does not normalize non-Elsa URLs", () => {
      const url = client.getUrl({
        method: "GET",
        url: "/api/v1/users/{id}",
        path: { id: "u-1" },
        body: { extra: "should-not-move" },
      })

      const parsed = new URL(url)
      expect(parsed.pathname).toBe("/api/v1/users/u-1")
      expect(parsed.searchParams.has("extra")).toBe(false)
    })

    it("wraps extended and created clients with Elsa normalization", () => {
      const extended = createClient({
        baseURL: "https://other.example.test",
      })
      const url = extended.getUrl({
        method: "GET",
        url: "/api/v1/elsa/definitions/{id}",
        body: { id: "def-7", draft: false },
      })

      expect(url).toBe("https://other.example.test/api/v1/elsa/definitions/def-7?draft=false")
      expect(extended.interceptors).toBeDefined()
      expect(extended.getConfig().baseURL).toBe("https://other.example.test")
    })

    it("exposes stream, getConfig, setConfig, and interceptors on wrapped client", () => {
      expect(typeof client.stream).toBe("function")
      expect(typeof client.getConfig).toBe("function")
      expect(typeof client.setConfig).toBe("function")
      expect(typeof client.extend).toBe("function")
      expect(typeof client.createClient).toBe("function")
      expect(client.interceptors).toBeDefined()
    })
  })
})

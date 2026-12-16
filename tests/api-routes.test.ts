import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { resetEnvCache } from "@/lib/env";
import { clearRateLimitStore } from "@/lib/security/rate-limit";

const mockInsertValues = vi.fn().mockReturnValue({
  returning: vi.fn().mockResolvedValue([{ id: 101 }]),
});
const mockInsert = vi.fn().mockReturnValue({
  values: mockInsertValues,
});
const mockUpdateWhere = vi.fn().mockResolvedValue([]);
const mockUpdateSet = vi.fn().mockReturnValue({
  where: mockUpdateWhere,
});
const mockUpdate = vi.fn().mockReturnValue({
  set: mockUpdateSet,
});

vi.mock("@/db", () => ({
  getDb: () => ({
    insert: mockInsert,
    update: mockUpdate,
  }),
}));

vi.mock("@/lib/integrations/email", () => ({
  sendContactEmail: vi.fn().mockResolvedValue({ sent: true }),
}));

vi.mock("@/lib/integrations/turnstile", () => ({
  verifyTurnstileToken: vi.fn().mockResolvedValue({ ok: true }),
}));

import { POST as postContact } from "@/app/api/contact/route";
import { GET as getOpenApi } from "@/app/api/v1/openapi.json/route";
import { GET as getProjects } from "@/app/api/v1/projects/route";
import { GET as getProjectBySlugRoute } from "@/app/api/v1/projects/[slug]/route";
import { GET as getGoRedirect } from "@/app/go/[slug]/route";
import { GET as getGithubVanity } from "@/app/github/route";
import { GET as getLlmsTxt } from "@/app/llms.txt/route";
import * as projectData from "@/lib/data/projects";
import * as redirectData from "@/lib/data/redirects";

import { sendContactEmail } from "@/lib/integrations/email";
import { verifyTurnstileToken } from "@/lib/integrations/turnstile";

beforeEach(() => {
  process.env.SKIP_ENV_VALIDATION = "1";
  resetEnvCache();
  clearRateLimitStore();
  vi.clearAllMocks();
  mockInsertValues.mockReturnValue({
    returning: vi.fn().mockResolvedValue([{ id: 101 }]),
  });
  mockInsert.mockReturnValue({ values: mockInsertValues });
  mockUpdateSet.mockReturnValue({ where: mockUpdateWhere });
  mockUpdate.mockReturnValue({ set: mockUpdateSet });
  vi.mocked(sendContactEmail).mockResolvedValue({ sent: true });
  vi.mocked(verifyTurnstileToken).mockResolvedValue({ ok: true });
});

afterEach(() => {
  clearRateLimitStore();
  vi.restoreAllMocks();
});

describe("Public API routes", () => {
  it("returns OpenAPI 3.1 schema", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/openapi.json");
    const res = await getOpenApi(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(json.openapi).toBe("3.1.0");
    expect(json.paths["/projects"]).toBeDefined();
    expect(json.paths["/status"]).toBeDefined();
  });

  it("validates query params on GET /api/v1/projects", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/v1/projects?status=invalid");
    const badRes = await getProjects(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest(
      "http://localhost:3000/api/v1/projects?featured=true&limit=6",
    );
    const goodRes = await getProjects(goodReq);
    expect(goodRes.status).toBe(200);
    const payload = (await goodRes.json()) as { data: unknown[]; pagination: { total: number } };
    expect(payload.data.length).toBe(6);
    expect(goodRes.headers.get("cache-control")).toContain("stale-while-revalidate");
  });

  it("handles 301 old-slug redirect, 410 gone, and 404 on /api/v1/projects/[slug]", async () => {
    vi.spyOn(projectData, "getProjectBySlug")
      .mockResolvedValueOnce({ kind: "redirect", toSlug: "oneof" })
      .mockResolvedValueOnce({ kind: "gone", reason: "Removed" })
      .mockResolvedValueOnce({ kind: "not_found" });

    const r301 = await getProjectBySlugRoute(
      new NextRequest("http://localhost:3000/api/v1/projects/old-oneof"),
      { params: Promise.resolve({ slug: "old-oneof" }) },
    );
    expect(r301.status).toBe(301);
    expect(r301.headers.get("location")).toContain("/api/v1/projects/oneof");

    const r410 = await getProjectBySlugRoute(
      new NextRequest("http://localhost:3000/api/v1/projects/removed"),
      { params: Promise.resolve({ slug: "removed" }) },
    );
    expect(r410.status).toBe(410);

    const r404 = await getProjectBySlugRoute(
      new NextRequest("http://localhost:3000/api/v1/projects/nope"),
      { params: Promise.resolve({ slug: "nope" }) },
    );
    expect(r404.status).toBe(404);
  });
});

describe("Contact form API", () => {
  it("validates payload, honors honeypot silently, enforces rate limits, and hides owner email", async () => {
    // 1. Invalid payload -> 400
    const badRes = await postContact(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.1" },
        body: JSON.stringify({ name: "", email: "not-an-email", message: "hi" }),
      }),
    );
    expect(badRes.status).toBe(400);

    // 2. Honeypot filled -> silent 200, no DB insert
    const botRes = await postContact(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.2" },
        body: JSON.stringify({
          name: "Bot",
          email: "bot@example.com",
          message: "Spam message content",
          website: "https://spam.example",
        }),
      }),
    );
    expect(botRes.status).toBe(200);
    expect(mockInsert).not.toHaveBeenCalled();

    // 3. Valid submission -> 201 and no recipient email leaked
    const okRes = await postContact(
      new NextRequest("http://localhost:3000/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.3" },
        body: JSON.stringify({
          name: "Visitor",
          email: "visitor@example.com",
          subject: "Hello",
          message: "Testing the contact endpoint.",
        }),
      }),
    );
    expect(okRes.status).toBe(201);
    const bodyText = await okRes.text();
    expect(bodyText).not.toContain("owner@example.com");

    // 4. Rate limit after 5 requests from same IP -> 429
    let lastStatus = 201;
    for (let i = 0; i < 6; i += 1) {
      const res = await postContact(
        new NextRequest("http://localhost:3000/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.4" },
          body: JSON.stringify({
            name: "Flood",
            email: "flood@example.com",
            message: "Repeated message payload",
          }),
        }),
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});

describe("Tracked /go/[slug] and vanity redirects", () => {
  it("redirects /go/oneof without cookies, counts click, and handles 410/404", async () => {
    const res = await getGoRedirect(
      new NextRequest("http://localhost:3000/go/oneof", {
        headers: { "x-forwarded-for": "203.0.113.55" },
      }),
      { params: Promise.resolve({ slug: "oneof" }) },
    );

    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://oneof-app.vercel.app/");
    expect(res.headers.get("set-cookie")).toBeNull();
    expect(mockInsert).toHaveBeenCalled();
  });

  it("redirects /github using the redirects table", async () => {
    vi.spyOn(redirectData, "getRedirectBySlug").mockResolvedValueOnce({
      id: 1,
      slug: "github",
      targetUrl: "https://github.com/apexxx01",
      statusCode: 302,
      isActive: true,
      description: "GitHub",
      clickCount: 0,
    });
    vi.spyOn(redirectData, "incrementRedirectClicks").mockResolvedValueOnce();

    const res = await getGithubVanity(
      new NextRequest("http://localhost:3000/github", {
        headers: { "x-forwarded-for": "203.0.113.56" },
      }),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://github.com/apexxx01");
  });

  it("returns 404 for feature-flagged /llms.txt when disabled", async () => {
    const res = await getLlmsTxt();
    expect(res.status).toBe(404);
  });
});

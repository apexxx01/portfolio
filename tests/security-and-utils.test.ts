import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  createSessionToken,
  isAllowedAdminLogin,
  verifySessionToken,
} from "@/lib/auth/session";
import { resetEnvCache } from "@/lib/env";
import { redactString, sanitizeLogValue } from "@/lib/logger";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { verifyGitHubWebhookSignature } from "@/lib/security/cron-auth";
import { buildSecurityHeaders } from "@/lib/security/headers";
import { hashIp } from "@/lib/security/ip";
import { renderSafeMarkdown } from "@/lib/security/markdown";
import { checkRateLimit, clearRateLimitStore } from "@/lib/security/rate-limit";

beforeEach(() => {
  process.env.SKIP_ENV_VALIDATION = "1";
  resetEnvCache();
  clearRateLimitStore();
});

afterEach(() => {
  clearRateLimitStore();
});

describe("markdown sanitizer", () => {
  it("strips scripts, event handlers, and javascript: links while keeping safe markdown", () => {
    const html = renderSafeMarkdown(
      '# Title\n\n<script>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">bad</a>\n\n[good](https://example.com)',
    );
    expect(html).toContain("<h1>Title</h1>");
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});

describe("PII redaction logger", () => {
  it("redacts emails, IPv4 addresses, and sensitive keys", () => {
    expect(redactString("Contact alice@example.com from 203.0.113.42")).toBe(
      "Contact [REDACTED_EMAIL] from [REDACTED_IP]",
    );
    const cleaned = sanitizeLogValue({
      email: "owner@example.com",
      authorization: "Bearer secret",
      cookie: "pf_admin_session=abc",
      nested: { note: "ping 198.51.100.7" },
    }) as Record<string, unknown>;

    expect(cleaned.email).toBe("[REDACTED]");
    expect(cleaned.authorization).toBe("[REDACTED]");
    expect(cleaned.cookie).toBe("[REDACTED]");
    expect((cleaned.nested as Record<string, unknown>).note).toBe("ping [REDACTED_IP]");
  });
});

describe("IP hashing & rate limiting", () => {
  it("hashes IPs deterministically with salt and never exposes raw IP", () => {
    const h1 = hashIp("203.0.113.10", "go");
    const h2 = hashIp("203.0.113.10", "go");
    const h3 = hashIp("203.0.113.11", "go");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain("203.0.113.10");
  });

  it("enforces sliding-window rate limits", async () => {
    const cfg = { bucket: "test", limit: 2, windowSeconds: 60 };
    const r1 = await checkRateLimit("user-1", cfg);
    const r2 = await checkRateLimit("user-1", cfg);
    const r3 = await checkRateLimit("user-1", cfg);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});

describe("CSRF, admin session, webhook HMAC, and CSP headers", () => {
  it("validates CSRF origins on mutations", () => {
    const getReq = new NextRequest("http://localhost:3000/api/admin/projects", {
      method: "GET",
    });
    expect(verifyCsrfOrigin(getReq)).toBe(true);

    const badPost = new NextRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(verifyCsrfOrigin(badPost)).toBe(false);

    const goodPost = new NextRequest("http://localhost:3000/api/admin/projects", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    expect(verifyCsrfOrigin(goodPost)).toBe(true);
  });

  it("allowlists only apexxx01 for admin sessions and rejects tampered tokens", () => {
    expect(isAllowedAdminLogin("apexxx01")).toBe(true);
    expect(isAllowedAdminLogin("APEXXX01")).toBe(true);
    expect(isAllowedAdminLogin("someone-else")).toBe(false);

    const valid = createSessionToken("apexxx01");
    expect(verifySessionToken(valid)?.login).toBe("apexxx01");
    expect(verifySessionToken(`${valid}tampered`)).toBeNull();

    const other = createSessionToken("other-user");
    expect(verifySessionToken(other)).toBeNull();
  });

  it("verifies GitHub webhook HMAC-SHA256 signatures", () => {
    const secret = "test-webhook-secret-1234";
    const body = JSON.stringify({ repository: { full_name: "apexxx01/oneof" } });
    // Precompute using node crypto
    const sig = `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;
    expect(verifyGitHubWebhookSignature(body, sig, secret)).toBe(true);
    expect(verifyGitHubWebhookSignature(body, "sha256=deadbeef", secret)).toBe(false);
    expect(verifyGitHubWebhookSignature(body, null, secret)).toBe(false);
  });

  it("emits strict CSP and security headers", () => {
    const headers = buildSecurityHeaders(true);
    expect(headers["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(headers["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
  });
});

import crypto from "node:crypto";

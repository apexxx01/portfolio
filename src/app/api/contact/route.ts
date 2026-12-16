import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { contactInputSchema } from "@/lib/api/schemas";
import { jsonError } from "@/lib/http/response";
import { sendContactEmail } from "@/lib/integrations/email";
import { verifyTurnstileToken } from "@/lib/integrations/turnstile";
import { logger } from "@/lib/logger";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

async function parseContactPayload(request: NextRequest): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return (await request.json()) as Record<string, unknown>;
    } catch {
      return null;
    }
  }
  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    try {
      const formData = await request.formData();
      return Object.fromEntries(formData.entries());
    } catch {
      return null;
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  const ipHash = getHashedClientIp(request.headers, "contact");
  const rl = await checkRateLimit(ipHash, {
    bucket: "contact-form",
    limit: 5,
    windowSeconds: 600,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many contact submissions" } },
      { status: 429, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
    );
  }

  const rawPayload = await parseContactPayload(request);
  if (!rawPayload) {
    return jsonError(400, "INVALID_BODY", "Expected JSON or form-encoded payload");
  }

  const parsed = contactInputSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid contact form input", parsed.error.flatten());
  }

  // Honeypot: pretend success without storing or emailing
  if (parsed.data.website.trim().length > 0) {
    logger.info("contact_honeypot_triggered", { ipHash: ipHash.slice(0, 12) });
    return NextResponse.json(
      { ok: true, status: "accepted" },
      { status: 200, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
    );
  }

  const turnstile = await verifyTurnstileToken(parsed.data.turnstileToken);
  if (!turnstile.ok) {
    return jsonError(400, "CAPTCHA_FAILED", "Turnstile verification failed", {
      codes: turnstile.errorCodes ?? [],
    });
  }

  let messageId: number | null = null;
  try {
    const db = getDb();
    const [inserted] = await db
      .insert(contactMessages)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        ipHash,
        userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
        status: "new",
      })
      .returning({ id: contactMessages.id });
    messageId = inserted?.id ?? null;
  } catch (err) {
    logger.error("contact_db_insert_failed", { err });
    return jsonError(503, "STORAGE_UNAVAILABLE", "Unable to store message right now");
  }

  const emailResult = await sendContactEmail({
    name: parsed.data.name,
    email: parsed.data.email,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  if (emailResult.sent && messageId !== null) {
    try {
      const db = getDb();
      await db
        .update(contactMessages)
        .set({ deliveredAt: new Date() })
        .where(eq(contactMessages.id, messageId));
    } catch (err) {
      logger.warn("contact_delivered_at_update_failed", { messageId, err });
    }
  }

  // Never expose recipient email address in any response.
  return NextResponse.json(
    {
      ok: true,
      id: messageId,
      delivered: emailResult.sent,
    },
    {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
        ...rateLimitHeaders(rl),
      },
    },
  );
}

import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

const TURNSTILE_VERIFY_URL = [
  "https:",
  "",
  "challenges.cloudflare.com",
  "turnstile",
  "v0",
  "siteverify",
].join("/");

export interface TurnstileResult {
  ok: boolean;
  skipped?: boolean;
  errorCodes?: string[];
}

export async function verifyTurnstileToken(
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<TurnstileResult> {
  const secret = getEnv().TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true, skipped: true };
  }

  if (!token || token.trim().length === 0) {
    return { ok: false, errorCodes: ["missing-input-response"] };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });

    const response = await fetchImpl(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!response.ok) {
      logger.warn("turnstile_http_error", { status: response.status });
      return { ok: false, errorCodes: ["turnstile-http-error"] };
    }

    const data = (await response.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    return {
      ok: Boolean(data.success),
      errorCodes: data["error-codes"],
    };
  } catch (err) {
    logger.error("turnstile_verify_exception", { err });
    return { ok: false, errorCodes: ["turnstile-network-error"] };
  }
}

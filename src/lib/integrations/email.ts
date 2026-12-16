import { Resend } from "resend";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface EmailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

export interface EmailSender {
  send(params: {
    to: string;
    from: string;
    subject: string;
    text: string;
    replyTo?: string;
  }): Promise<{ error: { message: string } | null }>;
}

function getDefaultEmailSender(): EmailSender | null {
  const env = getEnv();
  if (!env.RESEND_API_KEY) {
    return null;
  }
  const resend = new Resend(env.RESEND_API_KEY);
  return {
    send: async (params) => {
      const res = await resend.emails.send({
        from: params.from,
        to: params.to,
        subject: params.subject,
        text: params.text,
        replyTo: params.replyTo,
      });
      return { error: res.error ? { message: res.error.message } : null };
    },
  };
}

export async function sendContactEmail(
  payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  },
  senderOverride?: EmailSender,
): Promise<EmailSendResult> {
  const env = getEnv();
  const recipient = env.CONTACT_RECIPIENT_EMAIL;
  const from = env.RESEND_FROM_EMAIL;
  const sender = senderOverride ?? getDefaultEmailSender();

  if (!sender || !recipient || !from) {
    logger.warn("contact_email_skipped_unconfigured");
    return { sent: false, skipped: true };
  }

  try {
    const subjectLine = payload.subject
      ? `[Portfolio Contact] ${payload.subject}`
      : `[Portfolio Contact] New message from ${payload.name}`;
    const text = [
      `Name: ${payload.name}`,
      `Reply-To: ${payload.email}`,
      `Subject: ${payload.subject || "(none)"}`,
      "",
      payload.message,
    ].join("\n");

    const { error } = await sender.send({
      from,
      to: recipient,
      subject: subjectLine,
      text,
      replyTo: payload.email,
    });

    if (error) {
      logger.error("contact_email_failed", { reason: error.message });
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    logger.error("contact_email_exception", { err });
    return { sent: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

export async function sendDowntimeAlertEmail(
  payload: {
    projectTitle: string;
    projectSlug: string;
    url: string;
    statusCode: number | null;
    error: string | null;
    consecutiveFailures: number;
  },
  senderOverride?: EmailSender,
): Promise<EmailSendResult> {
  const env = getEnv();
  const recipient = env.CONTACT_RECIPIENT_EMAIL;
  const from = env.RESEND_FROM_EMAIL;
  const sender = senderOverride ?? getDefaultEmailSender();

  if (!sender || !recipient || !from) {
    logger.warn("downtime_alert_skipped_unconfigured", { slug: payload.projectSlug });
    return { sent: false, skipped: true };
  }

  try {
    const { error } = await sender.send({
      from,
      to: recipient,
      subject: `[Portfolio Link Down] ${payload.projectTitle} (${payload.consecutiveFailures} failed checks)`,
      text: [
        `Project: ${payload.projectTitle} (${payload.projectSlug})`,
        `URL: ${payload.url}`,
        `Consecutive failures: ${payload.consecutiveFailures}`,
        `Last HTTP status: ${payload.statusCode ?? "N/A"}`,
        `Error: ${payload.error ?? "None"}`,
        `Checked at: ${new Date().toISOString()}`,
      ].join("\n"),
    });

    if (error) {
      logger.error("downtime_alert_failed", { slug: payload.projectSlug, reason: error.message });
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    logger.error("downtime_alert_exception", { slug: payload.projectSlug, err });
    return { sent: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

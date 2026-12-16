"use client";

import { useState, type FormEvent } from "react";
import { playClick } from "@/lib/sound";

export function ContactFormClient({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    playClick();
    setStatus("sending");
    setFeedback("");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      subject: String(formData.get("subject") ?? ""),
      message: String(formData.get("message") ?? ""),
      website: String(formData.get("website") ?? ""),
      turnstileToken: String(formData.get("turnstileToken") ?? ""),
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
      };

      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error?.message ?? "Submission failed. Please check your inputs.");
        return;
      }

      setStatus("sent");
      setFeedback("Transmission received. Stored & dispatched.");
      form.reset();
    } catch {
      setStatus("error");
      setFeedback("Network error while sending message.");
    }
  };

  return (
    <form
      method="POST"
      action="/api/contact"
      onSubmit={handleSubmit}
      data-form="contact"
      data-turnstile-site-key={turnstileSiteKey}
      className="pf-panel pf-contact-form"
      style={{ display: "grid", gap: 16, maxWidth: 680 }}
    >
      <div>
        <label
          htmlFor="contact-name"
          style={{
            display: "block",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            marginBottom: 6,
          }}
        >
          Name *
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          required
          maxLength={120}
          className="pf-input"
          placeholder="Your name"
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          style={{
            display: "block",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            marginBottom: 6,
          }}
        >
          Email *
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          maxLength={254}
          className="pf-input"
          placeholder="you@domain.com"
        />
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          style={{
            display: "block",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            marginBottom: 6,
          }}
        >
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          maxLength={200}
          className="pf-input"
          placeholder="Collaboration / Hackathon / Systems"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          style={{
            display: "block",
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            marginBottom: 6,
          }}
        >
          Message *
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={5}
          maxLength={5000}
          rows={6}
          className="pf-textarea"
          placeholder="Write your message..."
        />
      </div>

      <div
        aria-hidden="true"
        data-honeypot="true"
        style={{ position: "absolute", left: "-9999px", opacity: 0, pointerEvents: "none" }}
      >
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <input type="hidden" name="turnstileToken" value="" data-field="turnstile-token" />

      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        <button
          type="submit"
          data-action="submit-contact"
          data-cursor="SEND"
          className="pf-btn-primary"
          disabled={status === "sending"}
        >
          {status === "sending" ? "TRANSMITTING..." : "SEND TRANSMISSION →"}
        </button>

        {feedback ? (
          <p
            role="status"
            style={{
              margin: 0,
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              color: status === "error" ? "var(--accent-danger)" : "var(--accent-ok)",
            }}
          >
            {feedback}
          </p>
        ) : null}
      </div>
    </form>
  );
}

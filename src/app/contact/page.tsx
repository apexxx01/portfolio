import { JsonLd } from "@/components/json-ld";
import { getEnv } from "@/lib/env";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  path: "/contact",
  title: "Contact — Shridhar Raikar (Apex)",
  description: "Send a message to Shridhar Raikar (Apex).",
  ogBadge: "contact",
});

export default function ContactPage() {
  const turnstileSiteKey = getEnv().NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  return (
    <main data-page="contact" className="pf-main pf-contact">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />

      <h1>Contact</h1>

      <form
        method="POST"
        action="/api/contact"
        data-form="contact"
        data-turnstile-site-key={turnstileSiteKey}
        className="pf-contact-form"
      >
        <div>
          <label htmlFor="contact-name">Name</label>
          <input id="contact-name" name="name" type="text" required maxLength={120} />
        </div>

        <div>
          <label htmlFor="contact-email">Email</label>
          <input id="contact-email" name="email" type="email" required maxLength={254} />
        </div>

        <div>
          <label htmlFor="contact-subject">Subject</label>
          <input id="contact-subject" name="subject" type="text" maxLength={200} />
        </div>

        <div>
          <label htmlFor="contact-message">Message</label>
          <textarea id="contact-message" name="message" required minLength={5} maxLength={5000} />
        </div>

        <div aria-hidden="true" data-honeypot="true">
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

        <button type="submit" data-action="submit-contact">
          Send
        </button>
      </form>
    </main>
  );
}

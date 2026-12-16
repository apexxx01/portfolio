import { ContactFormClient } from "@/components/contact-form-client";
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

      <header style={{ marginBottom: 32 }}>
        <p className="pf-eyebrow">{"//"} DIRECT CHANNEL · ZOD + TURNSTILE + RESEND</p>
        <h1 className="pf-hero-title" style={{ fontSize: "clamp(36px, 5vw, 68px)" }}>
          CONTACT
        </h1>
      </header>

      <ContactFormClient turnstileSiteKey={turnstileSiteKey} />
    </main>
  );
}

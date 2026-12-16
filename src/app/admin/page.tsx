import { asc, desc } from "drizzle-orm";
import { draftMode } from "next/headers";
import Link from "next/link";
import { getDb } from "@/db";
import { auditLogs, contactMessages, projects, redirects } from "@/db/schema";
import { getAdminSession } from "@/lib/auth/session";
import { getProfile } from "@/lib/data/profile";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export const metadata = buildPageMetadata({
  path: "/admin",
  title: "Admin — Portfolio",
  description: "Private portfolio administration.",
  noIndex: true,
});

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session) {
    return (
      <main data-page="admin-login" className="pf-main pf-admin-login">
        <div className="pf-panel" style={{ maxWidth: 520, margin: "64px auto", display: "grid", gap: 16 }}>
          <p className="pf-eyebrow" style={{ marginBottom: 0 }}>
            {"//"} RESTRICTED ACCESS · ALLOWLIST: APEXXX01
          </p>
          <h1 className="pf-section-heading">ADMIN CONSOLE</h1>
          <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 14 }}>
            Authentication required via GitHub OAuth. Only <code>apexxx01</code> is permitted.
          </p>
          <div>
            <a href="/api/auth/github" data-action="github-login" className="pf-btn-primary">
              SIGN IN WITH GITHUB →
            </a>
          </div>
        </div>
      </main>
    );
  }

  const { isEnabled: isDraftPreview } = await draftMode();
  const db = getDb();

  const [{ profile }, projectRows, redirectRows, messageRows, auditRows] =
    await Promise.all([
      getProfile(),
      db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.id)).catch(() => []),
      db.select().from(redirects).orderBy(asc(redirects.slug)).catch(() => []),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(50).catch(() => []),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50).catch(() => []),
    ]);

  return (
    <main
      data-page="admin"
      data-admin-login={session.login}
      data-draft-preview={String(isDraftPreview)}
      className="pf-main pf-admin"
      style={{ display: "grid", gap: 24 }}
    >
      <header className="pf-panel pf-admin-header" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
        <div>
          <p className="pf-eyebrow" style={{ marginBottom: 4 }}>
            {"//"} SIGNED IN AS @{session.login} · DRAFT PREVIEW: {isDraftPreview ? "ON" : "OFF"}
          </p>
          <h1 className="pf-section-heading">ADMIN COMMAND CENTER</h1>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <a href="/api/admin/export" data-action="export-json" className="pf-btn-ghost">
            EXPORT JSON
          </a>
          <Link href="/projects" className="pf-btn-ghost">
            VIEW PROJECTS
          </Link>
          <form method="POST" action="/api/auth/logout">
            <button type="submit" data-action="logout" className="pf-btn-primary">
              LOG OUT
            </button>
          </form>
        </div>
      </header>

      <section data-section="admin-profile" className="pf-panel pf-admin-profile">
        <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
          PROFILE ({profile.name} · {profile.handle})
        </h2>
        <p style={{ margin: 0, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-muted)" }}>
          {profile.location} — API: GET/PATCH /api/admin/profile
        </p>
      </section>

      <section data-section="admin-projects" className="pf-panel pf-admin-projects" style={{ overflowX: "auto" }}>
        <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
          PROJECTS ({projectRows.length})
        </h2>
        <table className="pf-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Slug</th>
              <th>Title</th>
              <th>Status</th>
              <th>Featured</th>
              <th>Draft</th>
              <th>Healthy</th>
            </tr>
          </thead>
          <tbody>
            {projectRows.map((p) => (
              <tr key={p.id} data-project-id={p.id} data-project-slug={p.slug}>
                <td>{p.sortOrder}</td>
                <td>{p.slug}</td>
                <td>{p.title}</td>
                <td>{p.status}</td>
                <td>{String(p.featured)}</td>
                <td>{String(p.isDraft)}</td>
                <td>{String(p.isHealthy)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="pf-detail-grid" style={{ marginTop: 0 }}>
        <section data-section="admin-redirects" className="pf-panel pf-admin-redirects">
          <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
            REDIRECTS ({redirectRows.length})
          </h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8, fontFamily: "var(--font-mono)", fontSize: 12 }}>
            {redirectRows.map((r) => (
              <li key={r.id} data-redirect-id={r.id}>
                /{r.slug} → {r.targetUrl} ({r.statusCode}, clicks: {r.clickCount})
              </li>
            ))}
          </ul>
        </section>

        <section data-section="admin-messages" className="pf-panel pf-admin-messages">
          <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
            MESSAGES ({messageRows.length})
          </h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8, fontFamily: "var(--font-mono)", fontSize: 12 }}>
            {messageRows.map((m) => (
              <li key={m.id} data-message-id={m.id} data-message-status={m.status}>
                [{m.status}] {m.name} — {m.subject || "(no subject)"}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section data-section="admin-audit" className="pf-panel pf-admin-audit">
        <h2 className="pf-section-heading" style={{ fontSize: 20, marginBottom: 14 }}>
          AUDIT LOG ({auditRows.length})
        </h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--text-secondary)" }}>
          {auditRows.map((a) => (
            <li key={a.id} data-audit-id={a.id}>
              {a.createdAt.toISOString()} — {a.actor} — {a.action} ({a.entityType}:{a.entityId})
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

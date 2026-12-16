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
        <h1>Admin</h1>
        <p>Authentication required (GitHub OAuth allowlisted to apexxx01).</p>
        <p>
          <a href="/api/auth/github" data-action="github-login" className="pf-login-link">
            Sign in with GitHub
          </a>
        </p>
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
    >
      <header className="pf-admin-header">
        <h1>Admin</h1>
        <p>Signed in as {session.login}</p>
        <p>Draft preview: {isDraftPreview ? "enabled" : "disabled"}</p>
        <nav aria-label="Admin actions">
          <a href="/api/admin/export" data-action="export-json">
            Export JSON
          </a>{" "}
          <Link href="/projects">View Projects</Link>
        </nav>
        <form method="POST" action="/api/auth/logout">
          <button type="submit" data-action="logout">
            Log out
          </button>
        </form>
      </header>

      <section data-section="admin-profile" className="pf-admin-profile">
        <h2>Profile</h2>
        <dl>
          <dt>Name</dt>
          <dd>{profile.name}</dd>
          <dt>Handle</dt>
          <dd>{profile.handle}</dd>
          <dt>Location</dt>
          <dd>{profile.location}</dd>
          <dt>Bio</dt>
          <dd>{profile.bio}</dd>
        </dl>
        <p>API: GET/PATCH /api/admin/profile</p>
      </section>

      <section data-section="admin-projects" className="pf-admin-projects">
        <h2>Projects ({projectRows.length})</h2>
        <p>
          API: GET/POST /api/admin/projects, GET/PATCH/DELETE /api/admin/projects/[id], POST
          /api/admin/projects/reorder
        </p>
        <table>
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

      <section data-section="admin-redirects" className="pf-admin-redirects">
        <h2>Redirects ({redirectRows.length})</h2>
        <p>API: GET/POST /api/admin/redirects, PATCH/DELETE /api/admin/redirects/[id]</p>
        <ul>
          {redirectRows.map((r) => (
            <li key={r.id} data-redirect-id={r.id}>
              /{r.slug} → {r.targetUrl} ({r.statusCode}, clicks: {r.clickCount})
            </li>
          ))}
        </ul>
      </section>

      <section data-section="admin-messages" className="pf-admin-messages">
        <h2>Messages ({messageRows.length})</h2>
        <p>API: GET /api/admin/messages, PATCH/DELETE /api/admin/messages/[id]</p>
        <ul>
          {messageRows.map((m) => (
            <li key={m.id} data-message-id={m.id} data-message-status={m.status}>
              [{m.status}] {m.name} — {m.subject || "(no subject)"}
            </li>
          ))}
        </ul>
      </section>

      <section data-section="admin-audit" className="pf-admin-audit">
        <h2>Audit Log ({auditRows.length})</h2>
        <p>API: GET /api/admin/audit</p>
        <ul>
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

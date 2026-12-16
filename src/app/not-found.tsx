import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main data-page="not-found" data-http-status="404" className="pf-main pf-not-found">
      <div className="pf-panel" style={{ maxWidth: 560, margin: "64px auto", display: "grid", gap: 16 }}>
        <p className="pf-eyebrow" style={{ marginBottom: 0 }}>
          {"//"} HTTP 404 · SIGNAL LOST
        </p>
        <h1 className="pf-hero-title" style={{ fontSize: 64, marginBottom: 0 }}>
          404
        </h1>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          The requested coordinate does not exist in this index.
        </p>
        <div>
          <Link href="/" className="pf-btn-primary">
            RETURN TO BASE →
          </Link>
        </div>
      </div>
    </main>
  );
}

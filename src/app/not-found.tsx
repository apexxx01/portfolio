import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main data-page="not-found" data-http-status="404" className="pf-main pf-not-found">
      <h1>404 — Not Found</h1>
      <p>The requested resource does not exist.</p>
      <p>
        <Link href="/" className="pf-link">
          Return home
        </Link>
      </p>
    </main>
  );
}

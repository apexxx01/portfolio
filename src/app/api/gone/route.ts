import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path") ?? "This resource";
  const safePath = path.replace(/[<>&"']/g, "");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>410 Gone</title></head>
<body data-page="gone" data-http-status="410">
  <main>
    <h1>410 — Gone</h1>
    <p>${safePath} has been permanently removed.</p>
    <p><a href="/">Return home</a></p>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 410,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

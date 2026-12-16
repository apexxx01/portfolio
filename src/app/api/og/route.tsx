import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

// Deliberately minimal placeholder OG template. Replace layout/styling during frontend design.
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const title = (searchParams.get("title") ?? "Shridhar Raikar (Apex)").slice(0, 120);
  const subtitle = (searchParams.get("subtitle") ?? "").slice(0, 200);
  const type = (searchParams.get("type") ?? "portfolio").slice(0, 40);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "#ffffff",
          color: "#000000",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 24 }}>{type}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 56, fontWeight: 700 }}>{title}</div>
          {subtitle ? <div style={{ fontSize: 28 }}>{subtitle}</div> : null}
        </div>
        <div style={{ fontSize: 22 }}>Shridhar Raikar (Apex)</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    },
  );
}

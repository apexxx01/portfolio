import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body data-app="portfolio">{children}</body>
    </html>
  );
}

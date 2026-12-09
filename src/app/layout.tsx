import type { Metadata } from "next";

import "./globals.css";

import SiteAnalytics from "@/components/SiteAnalytics";

export const metadata: Metadata = {
  metadataBase: new URL("https://aynm.dev"),
  title: "aynm.dev",
  description: "HRSM（春鮫）の個人サイトと、Discord コミュニティ illusion の公式サイトへの入口。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}

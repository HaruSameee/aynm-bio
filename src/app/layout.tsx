import type { Metadata } from "next";

import "./globals.css";

import SiteAnalytics from "@/components/SiteAnalytics";

export const metadata: Metadata = {
  title: "Aynm Bio",
  description: "Profile hosting service starter",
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

import type { Viewport } from "next";
import type { ReactNode } from "react";

// ブログは暗い海の配色なので、ブラウザのバーもそれに合わせる
export const viewport: Viewport = {
  themeColor: "#0d355a",
};

export default function BlogLayout({ children }: { children: ReactNode }) {
  return children;
}

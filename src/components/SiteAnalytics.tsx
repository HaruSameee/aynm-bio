"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** 自分しか開かない管理画面は数えない（/dashboard と /login） */
const ignored = ["/dashboard", "/login"];

function beforeSend(event: BeforeSendEvent) {
  const path = new URL(event.url).pathname;
  if (ignored.some((p) => path === p || path.startsWith(`${p}/`))) return null;
  return event;
}

/** Vercel Web Analytics。Cookieを使わず、ページビューと参照元を数える */
export default function SiteAnalytics() {
  return <Analytics beforeSend={beforeSend} />;
}

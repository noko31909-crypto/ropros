"use client";

import { Analytics } from "@vercel/analytics/next";
import { pageOnly } from "@/lib/page-only";

/** Page statistics that know which page was opened and nothing else about its address. */
export function PageViews() {
  return <Analytics beforeSend={(event) => ({ ...event, url: pageOnly(event.url) })} />;
}

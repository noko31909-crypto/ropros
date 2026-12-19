import type { NextConfig } from "next";

// Baseline security headers. Tighten the CSP once you add analytics, auth or image hosts.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  // allow-popups keeps sign-in popups working while cutting window.opener links from other origins
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Covers and photos are plain <img> tags (pre-sized WebP from the CDN, signed Supabase URLs), so the
    // optimizer stays off: /_next/image cannot be used to fetch or transform outside images.
    unoptimized: true,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The service worker must never be served stale, or updates to it would not reach learners.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
  // The AI section is gone: the parts finder moved to /finder (its ?parts= query is kept), and old links
  // to the removed assistant and generator land there too.
  async redirects() {
    return [
      { source: "/ai", destination: "/finder", permanent: true },
      { source: "/ai/:path*", destination: "/finder", permanent: true },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const securityHeaders = [
  // No one can load your app inside a frame → kills clickjacking
  { key: "X-Frame-Options", value: "DENY" },
  // Browser won't "guess" a file's type → blocks a sneaky trick
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Don't leak full URLs to other sites
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Turn off camera/mic/location (your app doesn't use them)
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Backstop if an XSS hole ever appears — "report-only" = just watches, won't break anything yet
  { key: "Content-Security-Policy-Report-Only", value: "default-src 'self'; frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
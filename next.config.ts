import type { NextConfig } from "next";

/**
 * Security headers applied to every route. CSP is a foundation level —
 * 'unsafe-inline' is required by Next.js hydration until nonce-based CSP
 * lands in SPEC-21. Tighten then; do not weaken elsewhere.
 */
const isDev = process.env.NODE_ENV === "development";

const csp = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; unsafe-eval only needed for dev tooling.
  `script-src 'self' 'unsafe-inline' https://www.paypal.com https://www.sandbox.paypal.com https://utt.impactcdn.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://*.cjdropshipping.com https://www.paypalobjects.com https://www.paypal.com https://*.impact.com https://*.impactradius-event.com",
  "media-src 'self' https://*.supabase.co",
  "font-src 'self'",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.paypal.com https://www.sandbox.paypal.com https://www.paypalobjects.com https://*.impact.com https://*.impactradius-event.com${isDev ? " ws: http://localhost:*" : ""}`,
  "frame-src 'self' https://www.paypal.com https://www.sandbox.paypal.com",
  "child-src 'self' https://www.paypal.com https://www.sandbox.paypal.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(self), usb=()",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Vercel's image-optimization endpoint returns 402 on this plan —
    // serve original files directly. All assets are small local webp/jpg.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  /**
   * Managed redirects (SPEC-07 §2). Code-managed for now — keep this list
   * small and permanent. Temporary campaign redirects belong in the admin
   * SEO workspace once it lands (Phase 7C).
   */
  async redirects() {
    return [
      { source: "/index", destination: "/", permanent: true },
      { source: "/home", destination: "/", permanent: true },
      { source: "/shop", destination: "/products", permanent: true },
      { source: "/dog-products", destination: "/products", permanent: true },
      { source: "/training-programs", destination: "/training", permanent: true },
      { source: "/articles", destination: "/journal", permanent: true },
      { source: "/blog", destination: "/journal", permanent: true },
      { source: "/buyping-guides", destination: "/guides", permanent: true },
      { source: "/buying-guide", destination: "/guides", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Static brand/graphic assets are content-stable but not content-hashed —
        // cache for a day with a long stale-while-revalidate window so repeat
        // visits are fast without pinning replaced files for a year.
        source: "/:dir(graphics|brand|images)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

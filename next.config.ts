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
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co",
  "font-src 'self'",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co${isDev ? " ws: http://localhost:*" : ""}`,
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
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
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
    ];
  },
};

export default nextConfig;

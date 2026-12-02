import type { NextConfig } from "next";

/**
 * Content-Security-Policy.
 *
 * A static policy (no per-request nonce to thread through the proxy into every
 * inline script): scripts and styles may only come from
 * our own origin, with 'unsafe-inline' because Next.js injects inline bootstrap
 * scripts and styles that cannot be hashed ahead of time. Everything else
 * (objects, framing, base URI, form targets, outbound connections) is locked to
 * 'self' or 'none'. All user text is rendered through React, which escapes it,
 * and JSON-LD goes through safeJsonLd(), so inline injection has no entry point.
 */
const csp = [
  "default-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  // Browser uploads go straight to Vercel Blob (see src/lib/upload/blob.ts).
  "connect-src 'self' https://vercel.com https://*.blob.vercel-storage.com",
  // React's dev mode needs eval() for debugging; production never gets 'unsafe-eval'.
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Production is always HTTPS; in dev (http://localhost) this directive would break assets.
  ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "X-Frame-Options", value: "DENY" },
  // Isolates this site's window from cross-origin pages that open it (Spectre-class and tab-nabbing leaks).
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
];

const nextConfig: NextConfig = {
  // Classic route segment config; consent-gated public routes use dynamic = "force-dynamic".
  cacheComponents: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // No Access-Control-Allow-Origin headers anywhere: same-origin only.
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async rewrites() {
    return {
      // The App Router cannot name a segment "[slug].md", so the Markdown view
      // of a profile is served by a route handler behind this rewrite.
      beforeFiles: [{ source: "/students/:slug([a-z0-9-]+)\\.md", destination: "/md/students/:slug" }],
      afterFiles: [],
      fallback: [],
    };
  },
  serverExternalPackages: ["@prisma/client", "unpdf"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

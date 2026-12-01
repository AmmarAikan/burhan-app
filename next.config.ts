import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/english-four-skills/listening": [
      "./assets/english-four/listening-v2.mp3",
    ],
  },
  // Bundle the Admin auth chain: some function runtimes disable native require(ESM).
  transpilePackages: ["firebase-admin", "jwks-rsa", "jose"],
  async rewrites() {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (
      process.env.NEXT_PUBLIC_FIREBASE_PROXY_AUTH !== "true" ||
      !project ||
      !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project) ||
      project.startsWith("demo-")
    )
      return [];
    return [
      {
        source: "/__/auth/:path*",
        destination: `https://${project}.firebaseapp.com/__/auth/:path*`,
      },
      {
        source: "/__/firebase/init.json",
        destination: `https://${project}.firebaseapp.com/__/firebase/init.json`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/__/auth/:path*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./src/lib/server/security-headers";

const nextConfig: NextConfig = {
  // Docker sets NEXT_OUTPUT=standalone for a slim runtime image; plain `npm start` uses the normal output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  poweredByHeader: false,
  images: { unoptimized: true, formats: ["image/avif", "image/webp"] },
  async redirects() {
    return [
      { source: "/dashboard", destination: "/family", permanent: false },
      { source: "/setup", destination: "/onboarding", permanent: false },
      { source: "/app", destination: "/app/video-call", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  turbopack: {
    rules: {
      "*.css": {
        // Tailwind's loader replaces CSS-module exports with {}. Keep *.module.css
        // on Turbopack's native css-module pipeline so styles.xxx matches hashed selectors.
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

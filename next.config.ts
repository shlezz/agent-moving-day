import type { NextConfig } from "next";

/**
 * Agent Moving Day is a static site. `next build` writes plain HTML, CSS and
 * JS to /out, which any static host can serve. There is no server.
 *
 * Set NEXT_PUBLIC_BASE_PATH when hosting under a sub-path, for example
 * "/agent-moving-day" on GitHub Pages.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  reactStrictMode: true,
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Model photos are uploaded through Server Actions.
    serverActions: { bodySizeLimit: "20mb" },
  },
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

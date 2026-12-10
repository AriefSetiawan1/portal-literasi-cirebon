import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplikasi ini sepenuhnya dinamis (sesi + query DB per request).
  // Cache Components tidak memberi manfaat di sini dan memaksa Suspense di tiap rute.
  cacheComponents: false,
  reactCompiler: true,
  devIndicators: false,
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

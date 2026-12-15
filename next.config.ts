import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Aplikasi ini sepenuhnya dinamis (sesi + query DB per request).
  // Cache Components tidak memberi manfaat di sini dan memaksa Suspense di tiap rute.
  cacheComponents: false,
  reactCompiler: true,
  devIndicators: false,
  // Akses dev lewat IP LAN/loopback (127.0.0.1) supaya chunk & HMR tidak diblokir.
  allowedDevOrigins: ["127.0.0.1", "26.186.213.184"],
  // Windows dev: avoid spawning a static-paths child process for dynamic routes.
  experimental: { workerThreads: process.platform === "win32" && process.env.NODE_ENV === "development" },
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

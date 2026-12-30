import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev badge sits on top of the phone nav bar.
  devIndicators: false,
  // Next 16.5.3 crashes on its own saved cache in development ("task is missing in memory"). Try without this after an update.
  experimental: { turbopackFileSystemCacheForDev: false },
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

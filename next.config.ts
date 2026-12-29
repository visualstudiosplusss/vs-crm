import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The dev badge sits on top of the phone nav bar.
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

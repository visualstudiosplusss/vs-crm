import type { MetadataRoute } from "next";

/** Lets people install the app. An iPhone only gives notifications to an installed one. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VS Shoots", short_name: "VS Shoots", description: "Plan shoots, crew and kit.",
    start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}

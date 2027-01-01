import type { MetadataRoute } from "next";

/** Lets people install the app. An iPhone only gives notifications to an installed one. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Harmon", short_name: "Harmon", description: "Plan shoots, crew and kit.",
    start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#ffffff",
    // The black reaches the edges, so a phone may cut the icon to any shape.
    icons: [192, 512].flatMap((size) => (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose }))),
  };
}

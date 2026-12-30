import type { KitCategory, KitItem } from "./types";

const names: Record<KitCategory, string[]> = {
  Camera: ["Sony FX3 #1", "Sony FX3 #2", "Sony A7 IV", "Canon R5"],
  Lens: ["24-70 f/2.8", "70-200 f/2.8", "16-35 f/2.8", "85 f/1.4", "90 macro"],
  Light: ["Aputure 600d", "Aputure 300x", "Tube light pair", "Softbox 120"],
  Sound: ["Wireless mic pair", "Shotgun mic", "Field recorder"],
  Support: ["Ronin RS3", "Tripod #1", "Tripod #2", "Slider"],
  Drone: ["DJI Mavic 3", "DJI Mini 4"],
};

export const KIT_CATEGORIES = Object.keys(names) as KitCategory[];

/** What the inventory starts with. */
export const KIT: KitItem[] = KIT_CATEGORIES.flatMap((category) =>
  names[category].map((name) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    category,
  })),
);

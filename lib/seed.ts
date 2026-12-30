import { KIT } from "./kit.ts";
import { addDays } from "./schedule.ts";
import { withSteps } from "./tasks.ts";
import type { Data, Shoot, Stamp, User } from "./types";

const users: User[] = (
  [
    ["nadia", "Nadia Perera", "admin"],
    ["ruwan", "Ruwan Silva", "manager"],
    ["tara", "Tara Fonseka", "manager"],
    ["ishara", "Ishara Jayasinghe", "creative"],
    ["dilan", "Dilan Costa", "creative"],
    ["mina", "Mina Rafiq", "creative"],
    ["kasun", "Kasun Dias", "camera"],
    ["leah", "Leah Fernando", "camera"],
    ["omar", "Omar Nazeer", "camera"],
    ["sahan", "Sahan Weera", "helper"],
    ["priya", "Priya Nair", "helper"],
    ["eva", "Eva Mendis", "editor"],
    ["ravi", "Ravi Kumar", "editor"],
  ] as const
).map(([id, name, role]) => ({ id, name, role, email: `${id}@example.com` }));

type Row = [
  offset: number, days: number, call: string, wrap: string, name: string, client: string, location: string,
  creative: string, camera: string, helper: string, kit: string, proposal: string,
  started?: string, ended?: string,
];

const rows: Row[] = [
  [-24, 1, "08:00", "14:00", "Villa lookbook", "Palmyra Stays", "Bentota Beach", "mina", "leah", "priya", "sony-fx3-1 24-70-f-2-8 dji-mavic-3 tripod-1", "Slow morning light through each room, ending on the pool at noon.", "08:12", "14:35"],
  [-17, 1, "10:00", "16:00", "Menu refresh", "Saffron Table", "Colombo 07", "ishara", "kasun", "", "canon-r5 90-macro softbox-120 tripod-2", "Top-down plates on dark stone. One hero dish per course.", "10:05", "15:40"],
  [-10, 1, "07:00", "12:00", "Factory walkthrough", "Lanka Steel Works", "Kelaniya", "dilan", "omar", "sahan", "sony-fx3-2 16-35-f-2-8 ronin-rs3 wireless-mic-pair", "One continuous walk from raw material to loading bay.", "07:20", "12:50"],
  [-6, 1, "15:00", "19:00", "Sunset campaign", "Kite & Co", "Kalpitiya Lagoon", "mina", "kasun", "priya", "sony-fx3-1 70-200-f-2-8 dji-mini-4", "Riders in silhouette. Keep the horizon low.", "14:50", "19:25"],
  [-3, 1, "09:00", "13:00", "Founder interview", "Orbit Labs", "World Trade Center, Colombo", "ishara", "leah", "", "sony-a7-iv 85-f-1-4 aputure-300x wireless-mic-pair tripod-1", "Two angles, no script. Ask about the first customer.", "09:10", "12:30"],
  [-1, 3, "", "", "Heritage film", "Fort House Hotel", "Galle Fort", "ishara", "kasun", "sahan", "sony-fx3-1 24-70-f-2-8 85-f-1-4 ronin-rs3 wireless-mic-pair dji-mavic-3", "Open on the ramparts at first light. Follow the caretaker through the house as it wakes up, then hold on the courtyard."],
  [0, 1, "14:00", "18:00", "Autumn drop", "Loom Studio", "Studio B, Rajagiriya", "dilan", "leah", "", "canon-r5 70-200-f-2-8 aputure-600d softbox-120", "Grey seamless, hard key light, no props."],
  [2, 1, "09:00", "15:00", "Coffee origin story", "Ridge Roasters", "Nuwara Eliya", "mina", "omar", "priya", "", "From picking to pour. Hands first, faces later."],
  [4, 2, "10:00", "17:00", "Showroom reveal", "Axis Motors", "Union Place, Colombo", "dilan", "leah", "sahan", "sony-fx3-2 16-35-f-2-8 slider tube-light-pair", ""],
  [7, 1, "08:00", "12:00", "Spring menu", "Saffron Table", "Colombo 07", "ishara", "omar", "", "", ""],
  [11, 1, "16:00", "20:00", "Rooftop session", "Night Market Radio", "Marine Drive, Colombo", "mina", "kasun", "priya", "sony-fx3-2 85-f-1-4 field-recorder", "Three songs, one take each, city lights behind."],
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Dummy data arranged around `now`, so there is always a live shoot today. */
export function seed(now: Stamp): Data {
  const today = now.slice(0, 10);
  const hour = Number(now.slice(11, 13));
  const liveCall = Math.max(0, hour - 2);

  const shoots = rows.map((row, i): Shoot => {
    const [offset, days, call, wrap, name, client, location, creative, camera, helper, kit, proposal, started, ended] = row;
    const date = addDays(today, offset);
    const code = `VS-${pad(141 + i).padStart(4, "0")}`;
    const live = call === "";
    return {
      id: code.toLowerCase(),
      code, name, client, location, date, proposal,
      endDate: addDays(date, days - 1),
      files: [],
      call: live ? `${pad(liveCall)}:00` : call,
      wrap: live ? `${pad(Math.min(23, hour + 4))}:30` : wrap,
      crew: { creative, camera, ...(helper && { helper }) },
      kit: kit.split(" ").filter(Boolean),
      logs: live
        ? [{ start: `${date}T09:10`, end: `${date}T16:25` }, { start: `${today}T${pad(liveCall)}:00` }]
        : started ? [{ start: `${date}T${started}`, end: `${date}T${ended}` }] : [],
      stages: [],
      tasks: [],
    };
  });
  // One project in the middle of its edit.
  const at = shoots.findIndex((shoot) => shoot.name === "Sunset campaign");
  const edit = withSteps(shoots[at]);
  shoots[at] = { ...edit, tasks: edit.tasks.map((task, i) => ({ ...task, assignee: i % 3 === 0 ? "kasun" : "eva", stage: edit.stages[[3, 2, 1][i] ?? 0].id })) };
  return { users, shoots, kit: KIT, titles: [] };
}

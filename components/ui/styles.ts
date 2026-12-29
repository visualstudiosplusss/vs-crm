const buttons = {
  ink: "bg-ink text-white hover:bg-coal",
  line: "border border-current hover:bg-ink hover:text-white hover:border-ink",
};

export const button = (kind: keyof typeof buttons = "ink") =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-body font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none ${buttons[kind]}`;

export const field =
  "w-full min-h-12 rounded-xl border border-line bg-white px-3.5 py-2.5 text-body outline-none placeholder:text-mute focus:border-ink focus:ring-1 focus:ring-ink disabled:bg-ground disabled:text-mute";

export const textLink = "inline-block py-2 text-small underline underline-offset-4";

export const list = "divide-y divide-line";

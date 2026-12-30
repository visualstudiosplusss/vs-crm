const buttons = {
  ink: "bg-ink text-white hover:bg-coal",
  line: "border-2 border-line bg-white hover:bg-ground",
};

export const button = (kind: keyof typeof buttons = "ink") =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-body font-semibold transition active:scale-97 disabled:opacity-40 disabled:pointer-events-none ${buttons[kind]}`;

export const field =
  "w-full min-h-12 rounded-2xl border-[1.5px] border-edge bg-white px-4 py-2 text-body outline-none placeholder:text-mute focus:border-ink focus:ring-1 focus:ring-ink disabled:border-line disabled:bg-ground disabled:text-mute";

/** Search and filters that stay at the top. The list blurs behind them, so its words do not show between the pills. */
export const pinned =
  "pointer-events-none sticky top-2 z-10 mb-6 grid grid-cols-1 gap-3 *:pointer-events-auto md:top-4 md:justify-items-center before:absolute before:-inset-x-2 before:-top-4 before:-bottom-6 before:-z-1 before:backdrop-blur-xl before:mask-b-from-75% md:before:-inset-x-5";

/** The search field in there. */
export const search = "glass min-h-12 w-full rounded-full pr-4 pl-12 text-body outline-none placeholder:text-mute focus:ring-2 focus:ring-ink";

/** A small fact or action on a card. Sits above the button that covers the card. */
export const meta =
  "relative z-1 inline-flex min-h-10 lg:min-h-8 min-w-0 items-center gap-1.5 rounded-lg px-2 text-small transition-colors hover:bg-ground has-focus-visible:outline-2 has-focus-visible:outline-offset-2";

/** A page that fills the screen on desktop, so everything on it is seen at once. The least height keeps small windows readable. */
export const frame = "lg:flex lg:h-[calc(100dvh-2rem)] lg:min-h-[38rem] lg:flex-col";

/** Desktop page grid: two columns, then three modules on wide screens. Cards in a row share their height. */
export const modules = "grid gap-4 grid-cols-1 max-lg:items-start lg:grid-cols-2 xl:grid-cols-3";

/** Small actions beside a title or in a row. */
export const chip =
  "inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border-2 border-line bg-white px-4 text-small font-medium transition hover:bg-ground active:scale-95";

/** One item in a list of links, as a white card of its own. */
export const tile = "flex min-h-15 items-center gap-3 rounded-xl border-[1.5px] border-line bg-white px-3.5 py-2.5 transition-colors hover:border-ink";

/** One line in a list of links. */
export const row = "flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-ground";

export const list = "divide-y divide-line";

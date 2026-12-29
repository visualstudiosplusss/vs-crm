import { IconButton } from "./icon-button";

/** Back, and an optional action, as glass buttons that stay at the top while the page scrolls. */
export function TopBar({ back, backLabel, children }: { back: string; backLabel: string; children?: React.ReactNode }) {
  return (
    <div className="pointer-events-none sticky top-[calc(0.5rem+env(safe-area-inset-top))] z-20 mb-2 flex items-center justify-between px-1.5 pt-0.5">
      <IconButton look="glass" icon="left" label={`Back to ${backLabel}`} href={back} />
      {children}
    </div>
  );
}

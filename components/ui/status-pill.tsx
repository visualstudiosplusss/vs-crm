import type { ShootStatus } from "@/lib/types";

export const STATUS_LABEL: Record<ShootStatus, string> = {
  live: "Live",
  upcoming: "Upcoming",
  between: "Between days",
  done: "Wrapped",
  unlogged: "Times missing",
};

export function StatusPill({ status }: { status: ShootStatus }) {
  const look = {
    live: "border border-ink bg-lime text-ink",
    upcoming: "border border-current",
    between: "border border-current",
    done: "bg-ink/8",
    unlogged: "border border-alert text-alert",
  }[status];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-tiny font-medium ${look}`}>
      {status === "live" && <span aria-hidden className="blink mr-1.5 size-1.5 rounded-full bg-ink lg:hidden" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

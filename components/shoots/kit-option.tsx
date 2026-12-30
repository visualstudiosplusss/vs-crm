import type { KitItem, Shoot } from "@/lib/types";
import { Icon } from "../ui/icon";

/** A kit checkbox, locked while another shoot has the item that day. */
export function KitOption({ item, checked, outWith, onToggle }: { item: KitItem; checked: boolean; outWith?: Shoot; onToggle: () => void }) {
  return (
    <label className="flex min-h-14 items-center gap-4 has-disabled:cursor-not-allowed">
      <input type="checkbox" checked={checked} disabled={!!outWith && !checked} onChange={onToggle} className="peer sr-only" />
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg border border-ink text-transparent peer-checked:pop peer-checked:bg-green peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:border-line peer-disabled:bg-ground">
        <Icon name="check" size={18} />
      </span>
      <span className="flex-1 font-medium peer-disabled:font-normal peer-disabled:text-mute">{item.name}</span>
      {outWith && <span className="text-right text-small text-mute">Out with {outWith.name}</span>}
    </label>
  );
}

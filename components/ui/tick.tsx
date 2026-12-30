import { Icon } from "./icon";

/** A box to tick with its words beside it. */
export const Tick = ({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) => (
  <label className="group flex min-h-12 cursor-pointer items-center gap-4">
    <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-lg border border-ink text-white peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">{checked && <Icon name="check" size={16} />}</span>
    {children}
  </label>
);

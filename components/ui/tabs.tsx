import { Icon, type IconName } from "./icon";

/** Different views of the same page, on a line under its title. */
export function Tabs<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly { value: T; label: string; icon: IconName }[]; value: T; onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-6 border-b max-sm:justify-between max-sm:gap-2 border-line">
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}
          className="-mb-px flex min-h-12 items-center gap-2 border-b-3 border-transparent font-medium aria-pressed:font-extrabold text-mute hover:text-ink aria-pressed:border-ink aria-pressed:text-ink">
          <span className="max-sm:hidden"><Icon name={option.icon} size={18} /></span> {option.label}
        </button>
      ))}
    </div>
  );
}

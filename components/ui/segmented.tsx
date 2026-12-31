import { GlassDrop } from "./glass-drop";

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** One choice out of a few. A drop of glass lies on the chosen one, like in the phone's bar. */
export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  const chosen = options.findIndex((option) => option.value === value);
  return (
    <div role="group" aria-label={label} className="overflow-x-auto rounded-full bg-ink/7 p-1 shadow-[inset_0_1px_3px_rgb(0_0_0/0.08)] [scrollbar-width:none]">
      {/* Equal widths, so the drop knows where each one is. */}
      <div className="relative grid min-w-max auto-cols-fr grid-flow-col">
      <GlassDrop at={chosen} count={options.length} />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="press relative min-h-11 rounded-full px-0.5 text-small font-medium text-mute hover:text-ink aria-pressed:text-ink sm:px-4"
        >
          {option.label}
        </button>
      ))}
      </div>
    </div>
  );
}

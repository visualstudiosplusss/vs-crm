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
    <div role="group" aria-label={label} className="overflow-x-auto rounded-full bg-well p-1 [scrollbar-width:none]">
      {/* Equal widths let the highlight slide by whole steps. */}
      <div className="relative grid min-w-max auto-cols-fr grid-flow-col">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 glass rounded-full transition-[translate] duration-500 ease-spring lg:transition-none"
        style={{ width: `${100 / options.length}%`, translate: `${chosen * 100}%` }}
      />
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="relative min-h-11 rounded-full px-0.5 text-small font-medium text-mute transition-colors hover:text-ink aria-pressed:text-ink sm:px-4"
        >
          {option.label}
        </button>
      ))}
      </div>
    </div>
  );
}

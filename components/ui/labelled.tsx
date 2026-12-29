/** A form control with its label above it. */
export function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-small font-medium">{label}</span>
      {children}
    </label>
  );
}

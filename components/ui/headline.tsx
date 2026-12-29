/** Two-tone headline: the second line sits back. */
export function Headline({ children, sub, size = "text-display" }: { children: React.ReactNode; sub?: React.ReactNode; size?: string }) {
  return (
    <h1 className={`${size} -ml-[0.04em] break-words`}>
      {children}
      {sub && <span className="block opacity-45">{sub}</span>}
    </h1>
  );
}

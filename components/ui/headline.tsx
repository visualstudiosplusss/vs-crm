/** Two-tone headline: the second line sits back. */
export function Headline({ children, sub, count, size = "text-display", as: Tag = "h1" }: { children: React.ReactNode; sub?: React.ReactNode; /** How many there are, right after the title. */ count?: number; size?: string; as?: "h1" | "h2" }) {
  return (
    <Tag className={`${size} -ml-[0.04em] break-words`}>
      {children}
      {count !== undefined && <span className="opacity-55"> ({count})</span>}
      {sub && <span className="block opacity-55">{sub}</span>}
    </Tag>
  );
}

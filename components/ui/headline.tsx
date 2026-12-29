/** Two-tone headline: the second line sits back. */
export function Headline({ children, sub, size = "text-display", as: Tag = "h1" }: { children: React.ReactNode; sub?: React.ReactNode; size?: string; as?: "h1" | "h2" }) {
  return (
    <Tag className={`${size} -ml-[0.04em] break-words`}>
      {children}
      {sub && <span className="block opacity-55">{sub}</span>}
    </Tag>
  );
}

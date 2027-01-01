import Link from "next/link";

const TINT = { blue: "bg-blue", amber: "bg-amber", green: "bg-green", red: "bg-red-soft text-red-deep", violet: "bg-violet", pink: "bg-pink" };

/** Words in a sentence, marked as with a highlighter. With an address they are a link. `steady` keeps one width, for a count that changes while someone looks at it. */
export function Mark({ tint, href, steady, children }: { tint: keyof typeof TINT; href?: string; steady?: boolean; children: React.ReactNode }) {
  const look = `rounded-[0.25rem] box-decoration-clone px-1 py-0.5 font-extrabold ${steady ? "inline-block min-w-22 text-center" : ""} ${tint === "red" ? "" : "text-ink"} ${TINT[tint]}`;
  return href ? <Link href={href} className={`${look} underline-offset-4 hover:underline`}>{children}</Link> : <span className={look}>{children}</span>;
}

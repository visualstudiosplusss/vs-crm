import { Inter_Tight } from "next/font/google";

const letters = Inter_Tight({ weight: "700", subsets: ["latin"] });

/** The mark and name of Harmon, sized by the font size. The app icons are drawn from the same strokes. */
export const Logo = ({ className }: { className: string }) => (
  <span className={`${letters.className} inline-flex items-center gap-[0.12em] leading-none tracking-[-0.035em] ${className}`}>
    <svg viewBox="16 -4 90 74" fill="none" stroke="currentColor" strokeWidth="13" aria-hidden className="w-[1.25em] shrink-0"><path d="M44 2L24 66M30 48C42 22 76 14 69 36C64 52 66 66 98 44" /></svg>
    harmon
  </span>
);

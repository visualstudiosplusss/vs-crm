import { Inter_Tight } from "next/font/google";

const letters = Inter_Tight({ weight: "700", subsets: ["latin"] });

/** The h on its own, as wide as `className` says. */
export const LogoMark = ({ className }: { className: string }) => (
  <svg viewBox="16 -4 90 74" fill="none" stroke="currentColor" strokeWidth="13" aria-hidden className={className}><path d="M44 2L24 66M27 56.4C36 27.6 76 14 69 36C64 52 66 66 98 44" /></svg>
);

/** The mark and name of Harmon, sized by the font size. The app icons are drawn from the same strokes. */
export const Logo = ({ className }: { className: string }) => (
  <span className={`${letters.className} inline-flex items-center gap-[0.12em] leading-none tracking-[-0.035em] ${className}`}>
    <LogoMark className="w-[1.25em] shrink-0" />
    harmon
  </span>
);

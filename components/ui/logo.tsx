/** Each side of the block is its own path, so where they overlap stays filled. */
const SIDES = [
  "M27.8 8L45.8 8L30.8 25L12.8 25Z",
  "M45.8 8L47 20L32 37L30.8 25Z",
  "M47 20L65 20L50 37L32 37Z",
  "M65 20L63.8 8L48.8 25L50 37Z",
  "M63.8 8L81.8 8L66.8 25L48.8 25Z",
  "M81.8 8L88.2 72L73.2 89L66.8 25Z",
  "M88.2 72L70.2 72L55.2 89L73.2 89Z",
  "M70.2 72L69.2 62L54.2 79L55.2 89Z",
  "M69.2 62L51.2 62L36.2 79L54.2 79Z",
  "M51.2 62L52.2 72L37.2 89L36.2 79Z",
  "M52.2 72L34.2 72L19.2 89L37.2 89Z",
  "M34.2 72L27.8 8L12.8 25L19.2 89Z",
  "M12.8 25L30.8 25L32 37L50 37L48.8 25L66.8 25L73.2 89L55.2 89L54.2 79L36.2 79L37.2 89L19.2 89Z",
  "M27.8 8L45.8 8L47 20L65 20L63.8 8L81.8 8L88.2 72L70.2 72L69.2 62L51.2 62L52.2 72L34.2 72Z",
];

/** The mark of Harmon: a block H with a smile. The app icons are drawn from the same shapes. */
export const Logo = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" strokeLinejoin="round" strokeWidth="3" className="shrink-0 fill-ink" aria-hidden>
    <g strokeWidth="10" className="stroke-ink">{SIDES.map((side) => <path key={side} d={side} />)}</g>
    <path d={SIDES.at(-1)} className="fill-white stroke-white" />
    <path d="M43 35C52 41 66 41 75 35C76 47 69 54 60 54S43 47 43 35z" className="stroke-ink" />
    <path d="M49 49.500C50 44 60 43.500 62.500 52.500C57 54 52 53 49 49.500z" className="fill-white" />
  </svg>
);

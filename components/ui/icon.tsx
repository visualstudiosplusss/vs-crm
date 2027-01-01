const paths = {
  home: <path d="M3.5 10.5 12 3l8.5 7.5V21h-6v-6.5h-5V21h-6z" />,
  calendar: <path d="M3.5 5h17v16h-17zM3.5 10h17M8 2.5V7M16 2.5V7" />,
  create: <path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM12 7.5v9M7.5 12h9" />,
  plus: <path d="M12 4v16M4 12h16" />,
  search: <path d="M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM16 16l5.5 5.5" />,
  person: <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3 21c0-4 4-6 9-6s9 2 9 6" />,
  people: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM1.5 20c0-3.5 3.3-5.5 7.5-5.5s7.5 2 7.5 5.5M16 3.5a4 4 0 0 1 0 7M18.5 15c2.4.8 4 2.5 4 5" />,
  bell: <path d="M5.5 17.5h13L17 15V10a5 5 0 0 0-10 0v5zM10 20.5h4" />,
  grip: <path fill="currentColor" d="M8 4h2v3H8zM14 4h2v3h-2zM8 10.5h2v3H8zM14 10.5h2v3h-2zM8 17h2v3H8zM14 17h2v3h-2z" />,
  left: <path d="M20 12H4M11 5l-7 7 7 7" />,
  right: <path d="M4 12h16M13 5l7 7-7 7" />,
  next: <path d="m9 5 7 7-7 7" />,
  check: <path d="m4 12.5 5.5 5.5L20 6.5" />,
  edit: <path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" />,
  reschedule: <path d="M20.5 11V5h-17v16H11M3.5 10h17M8 2.5V7M16 2.5V7M14 17.5h7.5M18 14l3.5 3.5L18 21" />,
  mail: <path d="M3 5.5h18v13H3zM3 6l9 7 9-7" />,
  camera: <path d="M3 7.5h4.5L9.5 4h5l2 3.5H21V20H3zM12 17a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5Z" />,
  tack: <path d="M8.5 3h7l-1 7 3.5 4H6l3.5-4zM12 14v7" />,
  lock: <path d="M5 10.5h14V21H5zM8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5v2.5" />,
  key: <path d="M14.5 13.5a5 5 0 1 0-4.6-3.05L3.5 16.9V20.5h3.6v-2.4h2.4v-2.4h1.7l1.55-1.55a5 5 0 0 0 1.75.35ZM16 8h.01" />,
  download: <path d="M12 4v11m0 0 4.5-4.5M12 15l-4.5-4.5M4.5 20h15" />,
  box: <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12l8.5-4.5M12 12v9" />,
  archive: <path d="M3 4h18v5H3zM4.5 9v11h15V9M9.5 13h5" />,
  folder: <path d="M3 5h6.5l2 3H21v12H3z" />,
  trash: <path d="M4 6.5h16M9 6.5V3.5h6v3M6 6.5 7 21h10l1-14.5M10 10.5v6.5M14 10.5v6.5" />,
  board: <path d="M3.5 4h5v16h-5zM15.5 4h5v11h-5zM9.5 4h5v7h-5z" />,
  chart: <path d="M4 20V11h4v9M10 20V4h4v16M16 20v-6h4v6M2.5 20h19" />,
  todo: <path d="m3 6 2 2 3.5-4M3 16l2 2 3.5-4M12.5 6.5H21M12.5 16.5H21" />,
  tick: <path d="M4 4h16v16H4zM8 12l3 3 5-6" />,
  leave: <path d="M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5" />,
  report: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  clip: <path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8L10 17a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />,
  flag: <path fill="currentColor" d="M5 21V4h13l-3 4.5 3 4.5H5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3.5} />,
  comment: <path d="M3.5 4.5h17v12H12L7.5 21v-4.5h-4z" />,
  send: <path d="M4 12h14M12 5l7 7-7 7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  undo: <path d="M8 4 3.5 8.5 8 13M4 8.5h10a5.5 5.5 0 0 1 0 11H8" />,
  play: <path fill="currentColor" d="M7 4.5v15l12-7.5z" />,
  stop: <path fill="currentColor" d="M6 6h12v12H6z" />,
  pin: <path d="M12 22s7-7 7-12.5A7 7 0 0 0 5 9.5C5 15 12 22 12 22ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
};

export type IconName = keyof typeof paths;

/** Solid versions for the current page in the nav. Icons not listed get a heavier stroke instead. */
const solid: Partial<Record<IconName, React.ReactNode>> = {
  home: <g fill="currentColor">{paths.home}</g>,
  calendar: (
    <>
      <path fill="currentColor" d="M3.5 5h17v16h-17z" />
      <path d="M8 2.5V5M16 2.5V5" />
      <path stroke="white" d="M4.5 10h15" />
    </>
  ),
  create: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" />
      <path stroke="white" d="M12 7.5v9M7.5 12h9" />
    </>
  ),
  tack: <g fill="currentColor">{paths.tack}</g>,
  folder: <g fill="currentColor">{paths.folder}</g>,
  people: <g fill="currentColor">{paths.people}</g>,
  person: <g fill="currentColor">{paths.person}</g>,
};

export function Icon({ name, size = 22, active = false }: { name: IconName; size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active && !solid[name] ? 3.25 : 2.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden data-icon={name} className="shrink-0">
      {(active && solid[name]) || paths[name]}
    </svg>
  );
}

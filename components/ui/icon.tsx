const paths = {
  home: <path d="M3.5 10.5 12 3l8.5 7.500V21h-6v-6.500h-5V21h-6z" />,
  calendar: <path d="M3.5 5h17v16h-17zM3.5 10h17M8 2.500V7M16 2.500V7" />,
  create: <path d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5ZM12 7.500v9M7.5 12h9" />,
  plus: <path d="M12 4v16M4 12h16" />,
  search: <path d="M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM16 16l5.5 5.5" />,
  person: <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3 21c0-4 4-6 9-6s9 2 9 6" />,
  people: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM1.5 20c0-3.5 3.3-5.5 7.5-5.500s7.5 2 7.5 5.500M16 3.500a4 4 0 0 1 0 7M18.5 15c2.4.8 4 2.5 4 5" />,
  left: <path d="M20 12H4M11 5l-7 7 7 7" />,
  right: <path d="M4 12h16M13 5l7 7-7 7" />,
  check: <path d="m4 12.5 5.5 5.500L20 6.5" />,
  pin: <path d="M12 22s7-7 7-12.500A7 7 0 0 0 5 9.500C5 15 12 22 12 22ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
};

export type IconName = keyof typeof paths;

/** Solid versions for the current page in the nav. Icons not listed get a heavier stroke instead. */
const solid: Partial<Record<IconName, React.ReactNode>> = {
  home: <g fill="currentColor">{paths.home}</g>,
  calendar: (
    <>
      <path fill="currentColor" d="M3.5 5h17v16h-17z" />
      <path d="M8 2.500V5M16 2.500V5" />
      <path stroke="white" d="M4.5 10h15" />
    </>
  ),
  create: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" />
      <path stroke="white" d="M12 7.500v9M7.5 12h9" />
    </>
  ),
  people: <g fill="currentColor">{paths.people}</g>,
  person: <g fill="currentColor">{paths.person}</g>,
};

export function Icon({ name, size = 22, active = false }: { name: IconName; size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active && !solid[name] ? 3 : 1.75} strokeLinejoin="round" aria-hidden className="shrink-0">
      {(active && solid[name]) || paths[name]}
    </svg>
  );
}

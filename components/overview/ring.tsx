/** How far along, as a circle that fills up. */
export function Ring({ share }: { share: number }) {
  return (
    <div className="relative mx-auto size-44">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="12" className="stroke-lilac-soft" />
        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="12" pathLength="100" strokeDasharray={`${share} 100`} className="stroke-lilac-deep" />
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center text-title">{share}%<span className="text-tiny tracking-normal text-mute">done</span></p>
    </div>
  );
}

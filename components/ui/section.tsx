/** A card with a heading. */
export function Section({ title, aside, children, className = "", count, fit, bare }: {
  title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string; count?: number;
  /** On desktop it keeps the height it is given, and a list that is too long scrolls inside it. */
  fit?: boolean;
  /** Without an edge, for what holds cards itself, so there are never cards in a card. */
  bare?: boolean;
}) {
  return (
    <section className={`${bare ? "max-lg:px-2 max-lg:py-2" : "rounded-block pane p-4 sm:p-5"} ${fit ? "lg:flex lg:min-h-0 lg:flex-col" : ""} ${className}`}>
      <div className="mb-3 flex min-h-8 items-center justify-between gap-4">
        <h2 className="flex min-w-0 items-center gap-2.5 text-lead font-extrabold">
          <span className="truncate">{title}</span>
          {count !== undefined && <span className="-ml-1"><Count>{count}</Count></span>}
        </h2>
        {aside}
      </div>
      {fit ? <div className="relative lg:-mx-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:px-2 lg:[scrollbar-width:thin]">{children}</div> : children}
    </section>
  );
}

/** A count in brackets with room for two digits, so what follows stays put when 9 becomes 10. */
export const SteadyCount = ({ children }: { children: React.ReactNode }) => <span className="inline-block min-w-[3.2ch] text-left">({children})</span>;

/** How many, in brackets right after a name. */
export const Count = ({ children, bad }: { children: React.ReactNode; bad?: boolean }) => <span className={`shrink-0 ${bad ? "font-extrabold text-red" : "text-mute"}`}>({children})</span>;

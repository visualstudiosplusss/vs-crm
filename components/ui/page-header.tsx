import { Headline } from "./headline";

/** The title of a page with one line under it, and its main control on the right. */
export function PageHeader({ title, sub, count, action, children }: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  count?: number;
  /** Stays beside the title, on phones too. */
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 px-2 pt-4 pb-6 md:px-0 md:pt-6">
      <div className={`min-w-0 ${action ? "flex-1" : ""}`}>
        <div className="flex items-center justify-between gap-4"><Headline size="text-title" count={count}>{title}</Headline>{action}</div>
        {sub && <p className="mt-2 leading-7 text-mute">{sub}</p>}
      </div>
      {children}
    </header>
  );
}

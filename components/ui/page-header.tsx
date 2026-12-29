import { Headline } from "./headline";

/** On desktop the headline takes two modules and the details sit in the third, under a black rule. */
export function PageHeader({ title, sub, before, children }: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  before?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="px-3 pt-6 pb-5 lg:mx-3 lg:mt-3 lg:grid lg:grid-cols-3 lg:gap-x-1.5 lg:border-t lg:border-ink lg:px-0 lg:pt-3 lg:pb-8">
      <div className="lg:col-span-2">
        {before && <p className="mb-4 lg:hidden">{before}</p>}
        <Headline sub={sub}>{title}</Headline>
      </div>
      <div className="lg:pl-5">
        {before && <p className="max-lg:hidden">{before}</p>}
        {children}
      </div>
    </header>
  );
}

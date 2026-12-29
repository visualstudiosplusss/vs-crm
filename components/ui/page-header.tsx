import { Headline } from "./headline";

export function PageHeader({ title, sub, before, children }: {
  title: React.ReactNode;
  sub?: React.ReactNode;
  before?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="px-3 pt-6 pb-5 lg:pt-8">
      {before && <p className="mb-4">{before}</p>}
      <Headline sub={sub}>{title}</Headline>
      {children}
    </header>
  );
}

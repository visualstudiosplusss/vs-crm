export function Section({ title, aside, children, className = "" }: { title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-block bg-white p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex min-h-8 items-center lg:min-h-14 lg:mb-4 lg:border-b lg:border-ink lg:pb-3 justify-between gap-3">
        <h2 className="text-heading">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

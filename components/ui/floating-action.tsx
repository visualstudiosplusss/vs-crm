/** Keeps a page's main action in reach: above the nav bar on phones, at the bottom edge on desktop. Place it last on the page. */
export function FloatingAction({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`sticky bottom-[calc(5.125rem+env(safe-area-inset-bottom))] z-10 mt-1.5 px-2.5 lg:bottom-1.5 lg:px-0 *:shadow-[0_8px_28px_rgb(14_14_14/0.25)] ${className}`}>
      {children}
    </div>
  );
}

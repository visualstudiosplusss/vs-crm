/** Keeps a page's main action in reach: above the nav bar on phones, at the bottom of the last column on desktop. Place it last on the page. */
export function FloatingAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="rise sticky bottom-[calc(5.125rem+env(safe-area-inset-bottom))] z-10 mt-1.5 px-2.5 lg:bottom-1.5 lg:ml-auto lg:w-[calc(50%-0.1875rem)] xl:w-[calc((100%-0.75rem)/3)] lg:px-0 *:shadow-[0_8px_28px_rgb(14_14_14/0.25)]">
      {children}
    </div>
  );
}

/** Keeps a page's main action in reach: above the nav bar on phones, at the bottom of the last column on desktop. Place it last on the page. */
export function FloatingAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="rise sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 mt-4 px-2 md:bottom-4 md:ml-auto md:w-80 md:px-0 *:[--lift:0_8px_28px_rgb(0_0_0/0.2)]! *:backdrop-blur-xl *:backdrop-saturate-150">
      {children}
    </div>
  );
}

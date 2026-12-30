/** Shows the moment a link is pressed, until its page is there. */
export default function Loading() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-content-center justify-items-center gap-3 text-mute">
      <span aria-hidden className="size-8 animate-spin rounded-full border-4 border-line border-t-ink motion-reduce:animate-none" />
      Loading…
    </div>
  );
}

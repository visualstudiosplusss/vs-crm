"use client";

import { useEffect, useRef } from "react";
import { IconButton } from "./icon-button";

/** A window over the page: from the bottom on phones, centred on desktop. Open for as long as it is rendered. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      // Closing goes through the page, so what is open and what the page thinks is open stay the same.
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="rise mx-auto mt-auto max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[1.75rem] glass-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-ink backdrop:bg-ink/10 backdrop:backdrop-blur-sm sm:mb-auto sm:rounded-[1.75rem] sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="min-w-0 pt-2 text-heading break-words">{title}</h2>
        <IconButton icon="close" label="Close" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}

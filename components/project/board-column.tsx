"use client";

import { useSortable } from "@dnd-kit/sortable";
import { Icon } from "../ui/icon";

/** Keeps columns apart from cards while dragging. */
export const COLUMN = "column:";

/** One column of the board, which managers move by its top. */
export function BoardColumn({ id, name, movable, current, look, top, dropRef, children }: {
  /** A stage's id, or a step. */
  id: string; name: string; movable: boolean; current?: boolean; look: string; top: React.ReactNode;
  dropRef?: (node: HTMLElement | null) => void; children: React.ReactNode;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: COLUMN + id, disabled: { draggable: !movable }, attributes: { roleDescription: "column you can move" },
  });
  return (
    <div
      ref={(node) => { setNodeRef(node); dropRef?.(node); }}
      data-column={id}
      aria-current={current ? "step" : undefined}
      style={{ transform: transform ? `translateX(${transform.x}px)` : undefined, transition }}
      className={`w-[80vw] shrink-0 snap-start rounded-block p-2 sm:w-72 lg:min-w-68 lg:flex-1 ${look} ${isDragging ? "relative z-10 opacity-80 shadow-[0_12px_32px_rgb(29_29_31/0.3)]" : ""}`}
    >
      <div {...(movable && listeners)} className={`flex min-h-11 items-center gap-2 px-2 ${movable ? "touch-manipulation select-none [-webkit-touch-callout:none] lg:cursor-grab" : ""}`}>
        {movable && <button type="button" ref={setActivatorNodeRef} {...attributes} aria-label={`Move column ${name}`} title="Hold and drag to move" className="-ml-2 grid h-11 w-6 shrink-0 cursor-grab place-items-center rounded-lg text-edge hover:text-ink"><Icon name="grip" size={18} /></button>}
        {top}
      </div>
      {children}
    </div>
  );
}

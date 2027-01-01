"use client";

import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useId, useState } from "react";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";

export type Row = { id: string; name: string; /** What it does, in a few words. */ note?: string };
const INPUT = "min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-mute";

/** A list of names to add to, rename, drag into another order and remove from. */
export function NameList({ label, rows, onChange, onAdd, add, more, end, least = 0 }: {
  label: string; rows: Row[]; onChange: (rows: Row[]) => void; /** Makes the new row. */ onAdd: () => Row;
  /** What the button says. */ add: string; /** Beside that button. */ more?: React.ReactNode; /** A last row that always stays. */ end?: React.ReactNode; /** How many have to stay. */ least?: number;
}) {
  const id = useId();
  const [fresh, setFresh] = useState<string>();
  const sensors = useSensors(useSensor(MouseSensor), useSensor(TouchSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const put = (after = rows.length) => { const row = onAdd(); setFresh(row.id); onChange(rows.toSpliced(after, 0, row)); };
  return (
    <div role="group" aria-label={label}>
      <h3 className="mb-2 text-small font-medium">{label}</h3>
      <DndContext id={id} sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
        const [from, to] = [active.id, over?.id].map((key) => rows.findIndex((row) => row.id === key));
        if (from >= 0 && to >= 0 && from !== to) onChange(arrayMove(rows, from, to));
      }}>
        <SortableContext items={rows} strategy={verticalListSortingStrategy}>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {rows.map((row, i) => (
              <Item key={row.id} row={row} fresh={row.id === fresh} fixed={rows.length <= least}
                onName={(name) => onChange(rows.with(i, { ...row, name }))} onEnter={() => put(i + 1)} onRemove={() => onChange(rows.toSpliced(i, 1))} />
            ))}
            {end && <li className="flex items-center gap-2 pr-2 pl-3">{end}</li>}
          </ul>
        </SortableContext>
      </DndContext>
      <div className="mt-2 flex flex-wrap items-center gap-x-4">
        <button type="button" onClick={() => put()} className="flex min-h-11 items-center gap-1.5 text-small font-bold text-blue-deep hover:underline"><Icon name="plus" size={16} /> {add}</button>
        {more}
      </div>
    </div>
  );
}

function Item({ row, fresh, fixed, onName, onEnter, onRemove }: { row: Row; fresh: boolean; fixed: boolean; onName: (name: string) => void; onEnter: () => void; onRemove: () => void }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: row.id });
  const called = row.name || "the new one";
  return (
    <li ref={setNodeRef} style={{ transform: transform ? `translateY(${transform.y}px)` : undefined, transition }} className={`flex items-center gap-1 pr-1 ${isDragging ? "relative z-10 rounded-xl bg-white shadow-lg" : ""}`}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move ${called}`} title="Drag to move" className="grid h-11 w-9 shrink-0 cursor-grab touch-none place-items-center text-edge hover:text-ink"><Icon name="grip" size={18} /></button>
      <span className="min-w-0 flex-1">
        <input aria-label="Name" autoFocus={fresh} maxLength={40} autoComplete="off" placeholder="Name" value={row.name} onChange={(e) => onName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (row.name.trim()) onEnter(); } }} className={INPUT} />
        {row.note && <span className="-mt-2 block pb-2 text-tiny text-mute">{row.note}</span>}
      </span>
      {!fixed && <IconButton look="bare" icon="close" label={`Remove ${called}`} onClick={onRemove} />}
    </li>
  );
}

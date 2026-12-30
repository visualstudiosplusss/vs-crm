"use client";

import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { canManage } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { canMoveTask, placeBefore, stageLook } from "@/lib/tasks";
import type { Shoot, Stage, Task } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon, type IconName } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Deadline, PRIORITY, StagePill } from "./task-labels";

type Props = { shoot: Shoot; onOpen: (taskId: string) => void; onStage: (stage?: Stage) => void; onAdd: (stage: string) => void };

/** The stages side by side. Cards move by mouse, by holding them on a phone, or with Space and the arrow keys. */
export function Board({ shoot, onOpen, onStage, onAdd }: Props) {
  const { me } = useApp();
  // How the cards lie during a drag, before anything is saved.
  const [draft, setDraft] = useState<Task[]>();
  const [held, setHeld] = useState<string>();
  const tasks = draft ?? shoot.tasks;
  const heldTask = tasks.find((task) => task.id === held);
  const plans = canManage(me) && !shoot.archived;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Holding first keeps swiping between the stages possible.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** Where the card would land over `over`: a stage, or another card. */
  const land = (from: Task[], id: string, over: string): Task[] => {
    const task = from.find((t) => t.id === id);
    const target = from.find((t) => t.id === over);
    const stage = target?.stage ?? (shoot.stages.some((s) => s.id === over) ? over : undefined);
    if (!task || !stage || over === id) return from;
    if (!target) return stage === task.stage ? from : placeBefore(from, { ...task, stage }, null);
    const column = from.filter((t) => t.stage === stage);
    // Moving down within a stage lands after the card it is over, as the preview shows.
    const down = stage === task.stage && column.indexOf(task) < column.indexOf(target);
    return placeBefore(from, { ...task, stage }, down ? column[column.indexOf(target) + 1]?.id : target.id);
  };
  const stop = () => { setDraft(undefined); setHeld(undefined); };
  const dragOver = ({ active, over }: DragOverEvent) => {
    const id = String(active.id);
    const target = over && (tasks.find((t) => t.id === over.id)?.stage ?? over.id);
    if (over && target !== tasks.find((t) => t.id === id)?.stage) setDraft(land(tasks, id, String(over.id)));
  };
  const drop = ({ active, over }: DragEndEvent) => {
    const id = String(active.id);
    const after = over ? land(tasks, id, String(over.id)) : tasks;
    const column = (list: Task[], stage: string) => list.filter((t) => t.stage === stage).map((t) => t.id);
    const task = after.find((t) => t.id === id);
    if (over && task) {
      const ids = column(after, task.stage);
      if (ids.join() !== column(shoot.tasks, task.stage).join()) tap({ do: "moveTask", id: shoot.id, task: id, stage: task.stage, before: ids[ids.indexOf(id) + 1] ?? null });
    }
    stop();
  };

  return (
    <DndContext id="board" sensors={sensors} collisionDetection={closestCorners} autoScroll={{ acceleration: 4 }} onDragStart={({ active }) => { setHeld(String(active.id)); setDraft(shoot.tasks); }} onDragOver={dragOver} onDragEnd={drop} onDragCancel={stop}>
      <div className={`-mx-2 flex items-start gap-2 overflow-x-auto overscroll-x-contain scroll-px-2 px-2 pb-4 lg:-mx-4 lg:scroll-px-4 lg:gap-4 lg:px-4 ${held ? "" : "snap-x snap-mandatory lg:snap-none"}`}>
        {shoot.stages.map((stage) => (
          <Column key={stage.id} shoot={shoot} stage={stage} tasks={tasks.filter((task) => task.stage === stage.id)} onOpen={onOpen} onEdit={plans ? () => onStage(stage) : undefined} onAdd={() => onAdd(stage.id)} />
        ))}
        {plans && <div className="shrink-0 snap-start pt-2"><IconButton look="glass" icon="plus" label="Add stage" onClick={() => onStage()} /></div>}
      </div>
      <DragOverlay>{heldTask && <Card shoot={shoot} task={heldTask} lifted />}</DragOverlay>
    </DndContext>
  );
}

function Column({ shoot, stage, tasks, onOpen, onEdit, onAdd }: { shoot: Shoot; stage: Stage; tasks: Task[]; onOpen: (id: string) => void; onEdit?: () => void; onAdd: () => void }) {
  const { setNodeRef } = useDroppable({ id: stage.id });
  return (
    <div ref={setNodeRef} className={`w-[80vw] shrink-0 snap-start rounded-block ${stageLook(shoot.stages, stage.id).column} p-2 sm:w-72 lg:min-w-68 lg:flex-1`}>
      <div className="flex min-h-11 items-center gap-2 px-2">
        <h2 className="flex min-w-0"><StagePill shoot={shoot} stage={stage} /></h2>
        <span className="mr-auto text-small text-mute">{tasks.length}</span>
        {onEdit && (
          <>
            <IconButton icon="more" label={`Edit stage ${stage.name}`} onClick={onEdit} />
            <IconButton icon="plus" label={`Add a task to ${stage.name}`} onClick={onAdd} />
          </>
        )}
      </div>
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul aria-label={stage.name} className="mt-2 grid min-h-24 content-start gap-2">
          {tasks.map((task) => <SortableCard key={task.id} shoot={shoot} task={task} onOpen={onOpen} />)}
        </ul>
      </SortableContext>
    </div>
  );
}

function SortableCard({ shoot, task, onOpen }: { shoot: Shoot; task: Task; onOpen: (id: string) => void }) {
  const { me } = useApp();
  const movable = canMoveTask(me, shoot, task);
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: { draggable: !movable }, attributes: { role: "group", roleDescription: "task you can move" },
  });
  return (
    <li
      ref={setNodeRef}
      {...(movable && { ...attributes, ...listeners })}
      aria-label={task.title}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`rounded-2xl select-none [-webkit-touch-callout:none] ${movable ? "touch-manipulation lg:cursor-grab" : ""} ${isDragging ? "opacity-30" : ""}`}
    >
      <Card shoot={shoot} task={task} onOpen={() => onOpen(task.id)} />
    </li>
  );
}

function Card({ shoot, task, lifted, onOpen }: { shoot: Shoot; task: Task; lifted?: boolean; onOpen?: () => void }) {
  const { users, today } = useApp();
  const who = users.find((user) => user.id === task.assignee);
  return (
    <div className={`relative rounded-2xl border border-line bg-white p-4 ${lifted ? "rotate-2 shadow-[0_12px_32px_rgb(14_14_14/0.3)]" : "lg:hover:border-ink"}`}>
      {/* The button covers the card, so a tap anywhere opens it. */}
      <button type="button" onClick={onOpen} className="block w-full text-left font-medium break-words after:absolute after:inset-0">{task.title}</button>
      <ul className="mt-2 space-y-2 text-small">
        {(task.link || task.comments.length > 0) && (
          <Fact icon={task.link ? "clip" : "comment"}>
            {[task.link && "Work linked", task.comments.length > 0 && `${task.comments.length} ${task.comments.length === 1 ? "comment" : "comments"}`].filter(Boolean).join(", ")}
          </Fact>
        )}
        <Fact icon="person">{who ? <><Avatar user={who} size={24} /> <span className="truncate">{who.name}</span></> : <span className="text-mute">Nobody yet</span>}</Fact>
        <Fact icon="calendar">{task.due ? <Deadline shoot={shoot} task={task} today={today} /> : <span className="text-mute">No deadline</span>}</Fact>
        <Fact icon="flag" tone={task.priority ? PRIORITY[task.priority].flag : "text-blue"}>{task.priority ? PRIORITY[task.priority].label : "Normal"}</Fact>
      </ul>
    </div>
  );
}

const Fact = ({ icon, tone = "text-mute", children }: { icon: IconName; tone?: string; children: React.ReactNode }) => (
  <li className="flex min-h-6 items-center gap-2"><span className={tone}><Icon name={icon} size={16} /></span>{children}</li>
);

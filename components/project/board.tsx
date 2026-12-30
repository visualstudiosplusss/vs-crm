"use client";

import {
  closestCorners, DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragOverEvent,
} from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useRef, useState } from "react";
import { canManage } from "@/lib/schedule";
import { columnsOf, editWaits } from "@/lib/projects";
import type { Change } from "@/lib/server/input";
import { tap, useApp } from "@/lib/store";
import { canMoveTask, canMoveTo, placeBefore, stageLook } from "@/lib/tasks";
import type { Project, Stage, Step, Task } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { meta } from "../ui/styles";
import { DriveLink } from "./drive-link";
import { BoardColumn, COLUMN } from "./board-column";
import { StepColumn } from "./step-columns";
import { TaskReview } from "./task-review";
import { Todos } from "./todos";
import { DueField, PriorityField, WhoField } from "./task-fields";
import { StageIcon } from "./task-labels";
import { ProgressBar } from "./project-card";
import { QuickAdd } from "./quick-add";

const isColumn = (id: string | number) => String(id).startsWith(COLUMN);
/** Columns land among columns, and cards among cards and stages. */
const nearest: CollisionDetection = (args) =>
  closestCorners({ ...args, droppableContainers: args.droppableContainers.filter(({ id }) => isColumn(id) === isColumn(args.active.id)) });

type Props = { project: Project; onOpen: (taskId: string) => void; onStage: (stage: Stage) => void };

/** The stages side by side. Cards move by mouse, by holding them on a phone, or with Space and the arrow keys. */
export function Board({ project, onOpen, onStage }: Props) {
  const { me } = useApp();
  // How the cards lie during a drag, before anything is saved.
  const [draft, setDraft] = useState<Task[]>();
  const [held, setHeld] = useState<string>();
  const tasks = draft ?? project.tasks;
  const heldTask = tasks.find((task) => task.id === held);
  const plans = canManage(me) && !project.archived;
  const columns = columnsOf(project);

  // A new stage lands before the last one, often off the screen, so the board goes to it.
  const track = useRef<HTMLDivElement>(null);
  const count = useRef(project.stages.length);
  useEffect(() => {
    if (project.stages.length > count.current) track.current?.querySelector(`[data-column="${project.stages.at(-2)?.id}"]`)?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    count.current = project.stages.length;
  }, [project.stages]);

  // Opens at the step the project is in, so an editor does not start at the proposal.
  useEffect(() => {
    const columns = [...(track.current?.children ?? [])] as HTMLElement[];
    const now = columns.find((column) => column.ariaCurrent === "step") ?? columns.find((column) => column.dataset.column === project.stages[0]?.id);
    if (now) track.current!.scrollTo({ left: now.offsetLeft - columns[0].offsetLeft });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the step changes, not on every save
  }, [project.step]);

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
    const stage = target?.stage ?? (project.stages.some((s) => s.id === over) ? over : undefined);
    // Where the task lay before the drag decides, not where the preview shows it.
    const real = project.tasks.find((t) => t.id === id);
    if (!task || !real || !stage || over === id || !canMoveTo(me, project, real, stage)) return from;
    if (!target) return stage === task.stage ? from : placeBefore(from, { ...task, stage }, null);
    const column = from.filter((t) => t.stage === stage);
    // Moving down within a stage lands after the card it is over, as the preview shows.
    const down = stage === task.stage && column.indexOf(task) < column.indexOf(target);
    return placeBefore(from, { ...task, stage }, down ? column[column.indexOf(target) + 1]?.id : target.id);
  };
  const stop = () => { setDraft(undefined); setHeld(undefined); };
  const dragOver = ({ active, over }: DragOverEvent) => {
    if (isColumn(active.id)) return;
    const id = String(active.id);
    const target = over && (tasks.find((t) => t.id === over.id)?.stage ?? over.id);
    if (over && target !== tasks.find((t) => t.id === id)?.stage) setDraft(land(tasks, id, String(over.id)));
  };
  const dropColumn = (from: string, to: string) => {
    const [at, next] = [columns.indexOf(from), columns.indexOf(to)];
    // Nothing goes after the last column, which is where finished work ends.
    const before = columns[Math.min(next > at ? next + 1 : next, columns.length - 1)];
    if (at !== next && before !== columns[at + 1]) tap({ do: "moveColumn", id: project.id, column: from, before } as Change);
  };
  const drop = ({ active, over }: DragEndEvent) => {
    if (isColumn(active.id)) {
      if (over) dropColumn(String(active.id).slice(COLUMN.length), String(over.id).slice(COLUMN.length));
      return stop();
    }
    const id = String(active.id);
    const after = over ? land(tasks, id, String(over.id)) : tasks;
    const column = (list: Task[], stage: string) => list.filter((t) => t.stage === stage).map((t) => t.id);
    const task = after.find((t) => t.id === id);
    if (over && task) {
      const ids = column(after, task.stage);
      if (ids.join() !== column(project.tasks, task.stage).join()) tap({ do: "moveTask", id: project.id, task: id, stage: task.stage, before: ids[ids.indexOf(id) + 1] ?? null });
    }
    stop();
  };

  return (
    <DndContext id="board" sensors={sensors} collisionDetection={nearest} autoScroll={{ acceleration: 4 }} onDragStart={({ active }) => { setHeld(String(active.id)); setDraft(project.tasks); }} onDragOver={dragOver} onDragEnd={drop} onDragCancel={stop}>
      <div ref={track} className={`relative -mx-2 flex items-start gap-2 overflow-x-auto overscroll-x-contain scroll-px-2 px-2 pb-4 md:-mx-5 md:scroll-px-5 md:gap-3 md:px-5 ${held ? "" : "snap-x snap-mandatory lg:snap-none"}`}>
        <SortableContext items={columns.map((column) => COLUMN + column)} strategy={horizontalListSortingStrategy}>
          {columns.map((column) => {
            const stage = project.stages.find((s) => s.id === column);
            return stage
              ? <Column key={column} project={project} stage={stage} tasks={tasks.filter((task) => task.stage === stage.id)} onOpen={onOpen} onEdit={plans ? () => onStage(stage) : undefined} />
              : <StepColumn key={column} project={project} step={column as Step} />;
          })}
        </SortableContext>
      </div>
      <DragOverlay>{heldTask && <Card project={project} task={heldTask} lifted />}</DragOverlay>
    </DndContext>
  );
}

function Column({ project, stage, tasks, onOpen, onEdit }: { project: Project; stage: Stage; tasks: Task[]; onOpen: (id: string) => void; onEdit?: () => void }) {
  const { setNodeRef } = useDroppable({ id: stage.id });
  return (
    <BoardColumn id={stage.id} name={stage.name} movable={!!onEdit && !stage.done} look={stageLook(project.stages, stage.id).column} dropRef={setNodeRef} top={<>
        <h2 className="flex min-w-0 items-center gap-2 font-medium"><StageIcon project={project} stage={stage.id} /><span className="truncate">{stage.name}</span></h2>
        {stage.locked && <span title="Only project managers move tasks in or out" className="text-mute"><Icon name="lock" size={16} /><span className="sr-only">Only project managers move tasks in or out</span></span>}
        <span className="mr-auto text-small text-mute">({tasks.length})</span>
        {onEdit && (
          <IconButton look="bare" icon="more" label={`Edit stage ${stage.name}`} onClick={onEdit} />
        )}
      </>}>
      {/* Said once here, not on every card. */}
      {stage.id === project.stages[0].id && editWaits(project) && <p className="px-2 pt-1 text-small text-mute">{editWaits(project)}</p>}
      <SortableContext items={tasks} strategy={verticalListSortingStrategy}>
        <ul aria-label={stage.name} className="mt-2 grid min-h-16 content-start gap-2">
          {tasks.map((task) => <SortableCard key={task.id} project={project} task={task} onOpen={onOpen} />)}
        </ul>
      </SortableContext>
      <QuickAdd project={project} stage={stage} />
    </BoardColumn>
  );
}

function SortableCard({ project, task, onOpen }: { project: Project; task: Task; onOpen: (id: string) => void }) {
  const { me } = useApp();
  const movable = canMoveTo(me, project, task, task.stage);
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: { draggable: !movable }, attributes: { role: "group", roleDescription: "task you can move" },
  });
  return (
    <li
      // Keys only pick up the card itself, so its own buttons keep working with a keyboard.
      ref={(node) => { setNodeRef(node); setActivatorNodeRef(node); }}
      {...(movable && { ...attributes, ...listeners })}
      aria-label={task.title}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`rounded-2xl select-none [-webkit-touch-callout:none] ${movable ? "touch-manipulation lg:cursor-grab" : ""} ${isDragging ? "outline-2 -outline-offset-2 outline-edge outline-dashed *:invisible" : ""}`}
    >
      <Card project={project} task={task} onOpen={() => onOpen(task.id)} />
    </li>
  );
}

/** Shows what matters, and lets whoever may change it do so right here. */
function Card({ project, task, lifted, onOpen }: { project: Project; task: Task; lifted?: boolean; onOpen?: () => void }) {
  const { me } = useApp();
  const at = project.stages.findIndex((stage) => stage.id === task.stage);
  // Where the client answers, the answer moves the card.
  const after = project.stages[at + 1];
  const next = after && !project.stages[at]?.review && canMoveTo(me, project, task, after.id) ? after : undefined;
  // Says why the person who does it cannot move it on.
  const waits = after && !next && !project.stages[at]?.review && canMoveTask(me, project, task);
  const review = project.stages[at]?.review;
  const total = task.todos.length, ticked = task.todos.filter((todo) => todo.done).length;

  return (
    <div className={`relative rounded-2xl bg-white p-4 ${lifted ? "rotate-2 shadow-[0_12px_32px_rgb(29_29_31/0.25)]" : "transition-shadow lg:hover:shadow-[0_4px_16px_rgb(29_29_31/0.12)]"}`}>
      <div className="-mx-2 -mt-2 mb-1 flex items-center justify-between empty:hidden"><PriorityField project={project} task={task} /><DueField project={project} task={task} /></div>
      {/* The button covers the card, so a tap anywhere else opens it. */}
      <button type="button" onClick={onOpen} className="block w-full text-left text-lead font-medium break-words after:absolute after:inset-0">{task.title}</button>
      {task.details && <p className="mt-1 line-clamp-2 text-small break-words text-mute">{task.details}</p>}
      {!review && <TaskReview project={project} task={task} short />}
      {total > 0 && (
        <div className="mt-4 text-small">
          <p className="mb-2 flex justify-between"><span>To-dos done</span><span>{Math.round((ticked / total) * 100)}%</span></p>
          <ProgressBar percent={(ticked / total) * 100} />
        </div>
      )}
      <div className="-mx-2 mt-3 -mb-2 flex flex-wrap items-center">
        <span className="mr-auto flex min-w-0"><WhoField project={project} task={task} /></span>
        <Todos project={project} task={task} short />
        <DriveLink link={task.link} of={task.title} change={canMoveTask(me, project, task) ? (link) => ({ do: "editTask", id: project.id, task: task.id, fields: { link } }) : undefined} short />
        {task.comments.length > 0 && <span className={`${meta} pointer-events-none px-1! text-mute`}><Icon name="comment" size={16} /><span className="sr-only">Comments: </span>{task.comments.length}</span>}
      </div>
      {review && <TaskReview project={project} task={task} short />}
      {waits && <p className="mt-3 flex items-center gap-2 text-small text-mute"><Icon name="lock" size={16} /> A project manager moves it on</p>}
      {next && (
        <button type="button" onClick={() => tap({ do: "moveTask", id: project.id, task: task.id, stage: next.id, before: null })}
          className="relative z-1 mt-4 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-ground px-2 text-small font-medium transition-colors hover:bg-ink hover:text-white">
          <span className="truncate">Move<span className="sr-only"> {task.title}</span> to {next.name}</span><Icon name="right" size={16} />
        </button>
      )}
    </div>
  );
}

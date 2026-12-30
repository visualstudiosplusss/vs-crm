"use client";

import type { Project } from "@/lib/types";
import { editWaits } from "@/lib/projects";
import { stageLook } from "@/lib/tasks";
import { QuickAdd } from "./quick-add";
import { DueField, PriorityField, StageField, WhoField } from "./task-fields";
import { StageIcon } from "./task-labels";

/** Every task under its stage, one line each. What can be changed is changed right in the line. */
export function TaskList({ project, onOpen }: { project: Project; onOpen: (taskId: string) => void }) {
  return (
    <div className="@container grid gap-4">
      {project.stages.map((stage, i) => {
        const tasks = project.tasks.filter((task) => task.stage === stage.id);
        return (
          <section key={stage.id} aria-label={stage.name} className="rounded-block pane p-2">
            <div className={`flex min-h-10 items-center gap-2 rounded-2xl px-3 ${stageLook(project.stages, stage.id).column}`}>
              <h2 className="flex min-w-0 items-center gap-2 font-medium"><StageIcon project={project} stage={stage.id} /><span className="truncate">{stage.name}</span></h2>
              <span className="text-small text-mute">({tasks.length})</span>
              {tasks.length > 0 && <span aria-hidden className="ml-auto hidden text-small text-mute @2xl:flex"><span className="w-32 pl-4">Who</span><span className="w-32 pl-4">Due date</span><span className="w-24 pl-4">Priority</span></span>}
            </div>
            {i === 0 && editWaits(project) && <p className="px-2 pt-1 text-small text-mute">{editWaits(project)}</p>}
            <ul>
              {tasks.map((task) => (
                <li key={task.id} className="relative flex min-h-12 items-start gap-1 border-t border-line first:border-t-0 @2xl:items-center">
                  <StageField project={project} task={task} />
                  <div className="min-w-0 flex-1 py-1 @2xl:flex @2xl:items-center @2xl:py-0">
                    {/* The button covers the line, so a tap anywhere else opens the task. */}
                    <button type="button" onClick={() => onOpen(task.id)} className="min-h-8 w-full min-w-0 flex-1 text-left font-medium break-words after:absolute after:inset-0 after:rounded-xl hover:after:bg-ink/4">
                      {task.title}{task.todos.length > 0 && <span className="ml-2 text-small font-normal text-mute">{task.todos.filter((todo) => todo.done).length}/{task.todos.length}<span className="sr-only"> to-dos done</span></span>}
                    </button>
                    <div className="-ml-2 flex items-center empty:hidden @2xl:ml-0 @2xl:*:w-32 @2xl:*:last:w-24">
                      <div className="flex min-w-0"><WhoField project={project} task={task} /></div>
                      <div className="flex min-w-0"><DueField project={project} task={task} /></div>
                      <div className="flex min-w-0"><PriorityField project={project} task={task} /></div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <QuickAdd project={project} stage={stage} />
          </section>
        );
      })}
    </div>
  );
}

"use client";

import { useState } from "react";
import { editWaits } from "@/lib/projects";
import { can, titleOf } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import { canComment, canMoveTask, canMoveTo, shortDay } from "@/lib/tasks";
import type { Project, Task } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Dialog } from "../ui/dialog";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Person } from "../ui/person";
import { field } from "../ui/styles";
import { DriveLink } from "./drive-link";
import { TaskForm } from "./task-form";
import { TaskReview, Verdict } from "./task-review";
import { Todos } from "./todos";
import { Deadline, PriorityPill, StageName } from "./task-labels";

export function TaskDialog({ project, task, onClose }: { project: Project; task: Task; onClose: () => void }) {
  const { me, everyone: users, today } = useApp();
  const [editing, setEditing] = useState(false);
  const plans = can(me, "tasks", project.space) && !project.archived;
  const moves = canMoveTask(me, project, task);
  const who = users.find((user) => user.id === task.assignee);

  if (editing) return <Dialog title="Edit task" onClose={() => setEditing(false)}><TaskForm project={project} task={task} onDone={() => setEditing(false)} /></Dialog>;
  return (
    <Dialog title={task.title} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-small">
        {task.priority && <PriorityPill priority={task.priority} />}
        {task.start && <span>Starts {shortDay(task.start)}</span>}
        {task.due ? <span>Due: <Deadline project={project} task={task} today={today} /></span> : <span className="text-mute">No due date</span>}
        {plans && (
          <span className="ml-auto flex gap-2">
            <IconButton icon="edit" label="Edit task" onClick={() => setEditing(true)} />
            <IconButton icon="trash" label="Delete task" onClick={() => { if (confirm(`Delete ${task.title}? Its comments go too.`)) { onClose(); tap({ do: "deleteTask", id: project.id, task: task.id }); } }} />
          </span>
        )}
      </div>
      <div className="mt-2">{who ? <Person user={who} detail={titleOf(who)} /> : <p className="py-2 text-mute">Nobody is assigned yet.</p>}</div>

      <div className="mt-4">
        {canMoveTo(me, project, task, task.stage) ? (
          <Labelled label="Stage">
            <select value={task.stage} onChange={(e) => tap({ do: "moveTask", id: project.id, task: task.id, stage: e.target.value, before: null })} className={field}>
              {project.stages.map((stage) => <option key={stage.id} value={stage.id} disabled={!canMoveTo(me, project, task, stage.id)}>{stage.name}</option>)}
            </select>
          </Labelled>
        ) : <StageName project={project} task={task} />}
      </div>

      {editWaits(project) && <p className="mt-2 text-small text-mute">{editWaits(project)}</p>}

      {task.details && <p className="mt-6 break-words whitespace-pre-line">{task.details}</p>}
      <div className="mt-4"><DriveLink link={task.link} of={task.title} change={moves ? (link) => ({ do: "editTask", id: project.id, task: task.id, fields: { link } }) : undefined} /></div>
      <TaskReview project={project} task={task} />
      <Todos project={project} task={task} />
      <Comments project={project} task={task} />
    </Dialog>
  );
}

function Comments({ project, task }: { project: Project; task: Task }) {
  const { me, everyone: users, shoots } = useApp();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function send(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setSending(true);
    const result = await save({ do: "commentTask", id: project.id, task: task.id, text: String(new FormData(form).get("text")) });
    setSending(false);
    setError(result.error ?? "");
    if (!result.error) form.reset();
  }

  return (
    <div className="mt-6 border-t border-line pt-4">
      <h3 className="font-medium">Comments</h3>
      <ul>
        {task.comments.map(({ id, by, at, text, approved }) => {
          const user = users.find((u) => u.id === by);
          return (
            <li key={id} className="flex gap-4 pt-4">
              {user && <Avatar user={user} />}
              <div className="min-w-0">
                <p className="text-small"><span className="font-medium">{user?.name}</span> <span className="text-mute">{shortDay(at.slice(0, 10))}, {at.slice(11)}</span></p>
                {approved !== undefined && <p className="mt-1"><Verdict approved={approved} /></p>}
                {text && <p className="mt-1 break-words whitespace-pre-line">{text}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      {!task.comments.length && <p className="mt-2 text-small text-mute">None yet.</p>}
      {canComment(me, project, shoots) && (
        <form onSubmit={send} className="mt-4 flex items-end gap-2">
          <textarea name="text" required rows={1} maxLength={2000} aria-label="Write a comment" placeholder="Write a comment" className={`${field} field-sizing-content`} />
          <button disabled={sending} aria-label="Send comment" className="grid size-12 shrink-0 place-items-center rounded-full glass-clear press disabled:opacity-40"><Icon name="send" size={20} /></button>
        </form>
      )}
      <p role="alert" className="mt-2 text-small text-red empty:hidden">{error}</p>
    </div>
  );
}

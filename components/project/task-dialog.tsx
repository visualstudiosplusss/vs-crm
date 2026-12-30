"use client";

import { useState } from "react";
import { canManage, titleOf } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import { canComment, canMoveTask, shortDay } from "@/lib/tasks";
import type { Shoot, Task } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Dialog } from "../ui/dialog";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Person } from "../ui/person";
import { button, field } from "../ui/styles";
import { TaskForm } from "./task-form";
import { Deadline, PriorityPill, StageName } from "./task-labels";

export function TaskDialog({ shoot, task, onClose }: { shoot: Shoot; task: Task; onClose: () => void }) {
  const { me, users, today } = useApp();
  const [editing, setEditing] = useState(false);
  const plans = canManage(me) && !shoot.archived;
  const moves = canMoveTask(me, shoot, task);
  const who = users.find((user) => user.id === task.assignee);

  if (editing) return <Dialog title="Edit task" onClose={() => setEditing(false)}><TaskForm shoot={shoot} task={task} onDone={() => setEditing(false)} /></Dialog>;
  return (
    <Dialog title={task.title} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-small">
        {task.priority && <PriorityPill priority={task.priority} />}
        {task.start && <span>Starts {shortDay(task.start)}</span>}
        {task.due ? <span>Deadline: <Deadline shoot={shoot} task={task} today={today} /></span> : <span className="text-mute">No deadline</span>}
        {plans && (
          <span className="ml-auto flex gap-2">
            <IconButton icon="edit" label="Edit task" onClick={() => setEditing(true)} />
            <IconButton icon="trash" label="Delete task" onClick={() => { if (confirm(`Delete ${task.title}? Its comments go too.`)) { onClose(); tap({ do: "deleteTask", id: shoot.id, task: task.id }); } }} />
          </span>
        )}
      </div>
      <div className="mt-2">{who ? <Person user={who} detail={titleOf(who)} /> : <p className="py-2 text-mute">Nobody is assigned yet.</p>}</div>

      <div className="mt-4">
        {moves ? (
          <Labelled label="Stage">
            <select value={task.stage} onChange={(e) => tap({ do: "moveTask", id: shoot.id, task: task.id, stage: e.target.value, before: null })} className={field}>
              {shoot.stages.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
            </select>
          </Labelled>
        ) : <StageName shoot={shoot} task={task} />}
      </div>

      {task.details && <p className="mt-6 break-words whitespace-pre-line">{task.details}</p>}
      {task.link && <a href={task.link} target="_blank" rel="noreferrer" className={`${button("line")} mt-4 w-full`}><Icon name="play" size={18} /> Open the work</a>}
      {moves && !plans && <LinkForm key={task.link} shoot={shoot} task={task} />}
      <Comments shoot={shoot} task={task} />
    </Dialog>
  );
}

/** For whoever does the work: where to watch the latest cut. */
function LinkForm({ shoot, task }: { shoot: Shoot; task: Task }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        tap({ do: "editTask", id: shoot.id, task: task.id, fields: { link: String(new FormData(e.currentTarget).get("link")).trim() || null } });
      }}
      className="mt-4 flex items-end gap-2"
    >
      <div className="min-w-0 flex-1"><Labelled label="Link to your work"><input name="link" type="url" maxLength={1000} defaultValue={task.link} placeholder="https://" className={field} /></Labelled></div>
      <button className={button()}>Save</button>
    </form>
  );
}

function Comments({ shoot, task }: { shoot: Shoot; task: Task }) {
  const { me, users } = useApp();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function send(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    setSending(true);
    const result = await save({ do: "commentTask", id: shoot.id, task: task.id, text: String(new FormData(form).get("text")) });
    setSending(false);
    setError(result.error ?? "");
    if (!result.error) form.reset();
  }

  return (
    <div className="mt-6 border-t border-line pt-4">
      <h3 className="font-medium">Comments</h3>
      <ul>
        {task.comments.map(({ id, by, at, text }) => {
          const user = users.find((u) => u.id === by);
          return (
            <li key={id} className="flex gap-4 pt-4">
              {user && <Avatar user={user} />}
              <div className="min-w-0">
                <p className="text-small"><span className="font-medium">{user?.name}</span> <span className="text-mute">{shortDay(at.slice(0, 10))}, {at.slice(11)}</span></p>
                <p className="break-words whitespace-pre-line">{text}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {!task.comments.length && <p className="mt-2 text-small text-mute">None yet.</p>}
      {canComment(me, shoot) && (
        <form onSubmit={send} className="mt-4 flex items-end gap-2">
          <textarea name="text" required rows={1} maxLength={2000} aria-label="Write a comment" placeholder="Write a comment" className={`${field} field-sizing-content`} />
          <button disabled={sending} aria-label="Send comment" className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40"><Icon name="send" size={20} /></button>
        </form>
      )}
      <p role="alert" className="mt-2 text-small text-alert empty:hidden">{error}</p>
    </div>
  );
}

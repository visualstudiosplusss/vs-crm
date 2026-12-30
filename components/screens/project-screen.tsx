"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { canManage } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isDone } from "@/lib/tasks";
import type { Stage } from "@/lib/types";
import { Board } from "../project/board";
import { NoTasks } from "../project/project-section";
import { StageDialog } from "../project/stage-dialog";
import { TaskDialog } from "../project/task-dialog";
import { TaskForm } from "../project/task-form";
import { StageDot } from "../project/task-labels";
import { TaskRows } from "../project/task-rows";
import { Timeline } from "../project/timeline";
import { WithShoot } from "../shoots/with-shoot";
import { Dialog } from "../ui/dialog";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { button } from "../ui/styles";
import { TopBar } from "../ui/top-bar";

const VIEWS = [{ value: "list", label: "List" }, { value: "board", label: "Board" }, { value: "timeline", label: "Timeline" }] as const;

export function ProjectScreen({ id }: { id: string }) {
  const { me } = useApp();
  const pathname = usePathname();
  const params = useSearchParams();
  const view = VIEWS.find((v) => v.value === params.get("view"))?.value ?? "board";
  const [adding, setAdding] = useState<{ stage?: string }>();
  const [stage, setStage] = useState<{ edit?: Stage }>();

  // The view and the open task live in the URL, so a link to them can be shared.
  const go = (next: string, taskId?: string) =>
    window.history.replaceState(null, "", `${pathname}?view=${next}${taskId ? `&task=${taskId}` : ""}`);

  return (
    <WithShoot id={id}>
      {(shoot) => {
        const open = shoot.tasks.find((task) => task.id === params.get("task"));
        const plans = canManage(me) && !shoot.archived;
        return (
          <>
            <TopBar back={`/shoots/${id}`} backLabel={shoot.name}>{plans && <IconButton look="glass" icon="chart" label="Project overview" href={`/overview?project=${id}`} />}</TopBar>
            <PageHeader title={shoot.name} sub={shoot.tasks.length ? `${shoot.tasks.filter((task) => isDone(shoot, task)).length} of ${shoot.tasks.length} done` : "Project board"} />
            {shoot.stages.length ? (
              <>
                <div className="mb-4 rounded-full bg-white p-1 lg:max-w-sm"><Segmented label="Show" options={VIEWS} value={view} onChange={(next) => go(next)} /></div>
                {view === "list" && (
                  <div className="grid gap-4">
                    {shoot.stages.map((s) => (
                      <Section key={s.id} title={s.name} aside={<StageDot shoot={shoot} stage={s.id} />}>
                        {shoot.tasks.some((t) => t.stage === s.id)
                          ? <TaskRows project={false} tasks={shoot.tasks.filter((t) => t.stage === s.id).map((task) => ({ shoot, task }))} />
                          : <p className="text-mute">Nothing here.</p>}
                      </Section>
                    ))}
                  </div>
                )}
                {view === "board" && <Board shoot={shoot} onOpen={(task) => go(view, task)} onStage={(edit) => setStage({ edit })} onAdd={(to) => setAdding({ stage: to })} />}
                {view === "timeline" && <Timeline shoot={shoot} onOpen={(task) => go(view, task)} />}
              </>
            ) : <Section title="No tasks yet"><NoTasks shoot={shoot} /></Section>}
            {plans && <FloatingAction><button onClick={() => setAdding({})} className={`${button()} w-full`}><Icon name="plus" size={20} /> Add a task</button></FloatingAction>}
            {open && <TaskDialog key={open.id} shoot={shoot} task={open} onClose={() => go(view)} />}
            {adding && <Dialog title="New task" onClose={() => setAdding(undefined)}><TaskForm shoot={shoot} stage={adding.stage} onDone={() => setAdding(undefined)} /></Dialog>}
            {stage && <StageDialog shoot={shoot} stage={shoot.stages.find((s) => s.id === stage.edit?.id)} onClose={() => setStage(undefined)} />}
          </>
        );
      }}
    </WithShoot>
  );
}

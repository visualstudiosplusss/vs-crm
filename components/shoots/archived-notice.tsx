import { useRouter } from "next/navigation";
import { can, crewOf, unarchive } from "@/lib/schedule";
import { save, setNotice, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { Icon } from "../ui/icon";
import { Section } from "../ui/section";
import { button } from "../ui/styles";

/** Shown on an archived shoot. Managers can bring it back or delete it for good. */
export function ArchivedNotice({ shoot }: { shoot: Shoot }) {
  const { me, everyone: users, shoots, today } = useApp();
  const router = useRouter();
  const back = unarchive(shoot, shoots, today);
  const lostCrew = crewOf(shoot, users).filter((user) => !crewOf(back, users).includes(user));
  const lostKit = shoot.kit.length - back.kit.length;

  const restore = async () => {
    const { error } = await save({ do: "restore", id: shoot.id });
    setNotice(error ?? "");
    if (!error && lostCrew.length) router.push(`/shoots/${shoot.id}/edit`);
  };
  const remove = async () => {
    if (!confirm(`Delete ${shoot.name} for good? Its crew, kit and recorded times go too. The project stays. This cannot be undone.`)) return;
    const { error } = await save({ do: "deleteShoot", id: shoot.id });
    setNotice(error ?? "");
    if (!error) router.replace(`/projects/${shoot.project}`);
  };

  return (
    <Section title="Archived" className="mb-4">
      <p className="text-mute">Hidden from the calendar and lists. Its crew and kit are free for other shoots.</p>
      {can(me, "shoots", shoot.space) && (
        <>
          {lostCrew.length > 0 && <p className="mt-2 text-small text-red">Now on another shoot, so you will need to pick someone else: {lostCrew.map((user) => user.name).join(", ")}.</p>}
          {lostKit > 0 && <p className="mt-2 text-small text-red">{lostKit} kit {lostKit === 1 ? "item is" : "items are"} now out with another shoot and will come off this one.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={restore} className={button()}><Icon name="undo" size={20} /> Restore</button>
            <button onClick={remove} className={`${button("line")} text-red`}><Icon name="trash" size={20} /> Delete</button>
          </div>
        </>
      )}
    </Section>
  );
}

import { crewOf } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";

export function CrewStack({ shoot, users, size = 32 }: { shoot: Shoot; users: User[]; size?: number }) {
  const crew = crewOf(shoot, users);
  return (
    <span className="flex -space-x-0.5" role="img" aria-label={`Crew: ${crew.map((u) => u.name).join(", ")}`}>
      {crew.map((user) => <Avatar key={user.id} user={user} size={size} />)}
    </span>
  );
}

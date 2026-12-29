import type { User } from "@/lib/types";
import { Avatar } from "./avatar";

/** Face, name and one line of detail, with room for an action on the right. */
export function Person({ user, detail, size, children }: {
  user: User;
  detail?: React.ReactNode;
  size?: number;
  children?: React.ReactNode;
}) {
  return (
    <span className="flex w-full items-center gap-3 py-2.5 text-left">
      <Avatar user={user} size={size} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{user.name}</span>
        {detail && <span className="block truncate text-small opacity-70">{detail}</span>}
      </span>
      {children}
    </span>
  );
}

import type { User } from "@/lib/types";

export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const [first = "", second = ""] = user.name.trim().split(/\s+/);
  return (
    <span
      title={user.name}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="inline-grid shrink-0 place-items-center rounded-full border border-current bg-white font-medium text-ink"
    >
      {(first.charAt(0) + second.charAt(0)).toUpperCase()}
    </span>
  );
}

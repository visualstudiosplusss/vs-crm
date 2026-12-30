import type { User } from "@/lib/types";

export function Avatar({ user, size = 36 }: { user: User; size?: number }) {
  const [first = "", second = ""] = user.name.trim().split(/\s+/);
  // The same person always has the same colour.
  const tone = ["bg-violet", "bg-pink", "bg-sky", "bg-peach"][[...user.name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4];
  return (
    <span
      title={user.name}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-ink ring-2 ring-white ${tone}`}
    >
      {(first.charAt(0) + second.charAt(0)).toUpperCase()}
    </span>
  );
}

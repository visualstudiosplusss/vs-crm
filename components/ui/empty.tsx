import Link from "next/link";
import { button } from "./styles";

export function Empty({ children, href, action }: { children: React.ReactNode; href?: string; action?: string }) {
  return (
    <div className="py-6 text-mute">
      <p>{children}</p>
      {href && (
        <Link href={href} className={`${button("line")} mt-4 text-ink`}>
          {action}
        </Link>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

/** The drop of glass on the chosen one of `count` equal places. Flows to the next one when `at` changes; below 0 hides it. */
export function GlassDrop({ at, count }: { at: number; count: number }) {
  const [drop, setDrop] = useState({ at, forward: true });
  if (drop.at !== at) setDrop({ at, forward: at > drop.at });

  // The drop gets thinner while it stretches, swells as it lands, then settles.
  const glass = useRef<HTMLSpanElement>(null);
  const last = useRef(at);
  useEffect(() => {
    if (last.current === at) return;
    last.current = at;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glass.current?.animate({ transform: ["scaleY(1)", "scaleY(0.8)", "scale(1.06, 1.14)", "scaleY(1)"] }, { duration: 550, easing: "ease-out" });
  }, [at]);

  const share = 100 / count;
  const slot = Math.max(0, at);
  // The leading edge moves faster than the trailing one, so the glass stretches like a drop.
  const [left, right] = drop.forward ? ["0.6s", "0.3s"] : ["0.3s", "0.6s"];
  return (
    <span
      ref={glass}
      aria-hidden
      className={`glass absolute inset-y-0 rounded-full ease-spring ${at < 0 ? "opacity-0" : ""}`}
      style={{
        left: `${slot * share}%`,
        right: `${(count - 1 - slot) * share}%`,
        transitionProperty: "left, right, opacity",
        transitionDuration: `${left}, ${right}, 0.3s`,
      }}
    />
  );
}

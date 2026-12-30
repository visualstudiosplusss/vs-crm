"use client";

import { useId, useState } from "react";
import { field } from "./styles";

/** A text field that offers what was typed before. Anything new can still be typed. */
export function Suggest({ name, options, defaultValue = "", ...input }: { name: string; options: string[]; defaultValue?: string; required?: boolean; maxLength?: number }) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  const typed = value.trim().toLowerCase();
  const found = options.filter((option) => option.toLowerCase().includes(typed) && option.toLowerCase() !== typed).slice(0, 6);
  const shown = open && found.length > 0;
  const pick = (option: string) => { setValue(option); setOpen(false); setAt(-1); };
  return (
    <span className="relative block">
      <input {...input} name={name} value={value} autoComplete="off" role="combobox" aria-expanded={shown} aria-controls={id} aria-autocomplete="list" aria-activedescendant={shown && at >= 0 ? `${id}${at}` : undefined}
        onChange={(e) => { setValue(e.target.value); setOpen(true); setAt(-1); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") return setOpen(false);
          if (e.key === "Enter" && shown && at >= 0) { e.preventDefault(); return pick(found[at]); }
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          setOpen(true);
          if (found.length) setAt((at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + found.length) % found.length);
        }} className={field} />
      <ul id={id} role="listbox" aria-label="Suggestions" hidden={!shown} className="absolute inset-x-0 top-full z-20 mt-1 rounded-2xl border border-line bg-white p-1.5 text-small shadow-[0_8px_32px_rgb(29_29_31/0.18)]">
        {/* Pressing must not take the focus away first, or the list closes before the click. */}
        {found.map((option, i) => <li key={option} id={`${id}${i}`} role="option" aria-selected={i === at} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.preventDefault(); pick(option); }} className="flex min-h-10 cursor-pointer items-center rounded-[0.625rem] px-3 hover:bg-ground aria-selected:bg-green-soft">{option}</li>)}
      </ul>
    </span>
  );
}

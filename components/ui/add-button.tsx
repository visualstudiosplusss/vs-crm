"use client";

import { useState } from "react";
import { Dialog } from "./dialog";
import { Icon } from "./icon";
import { chip } from "./styles";

/** Beside a page's title: opens the form in a window, so the page itself starts with what is already there. */
export function AddButton({ label, title, children }: { label: string; title: string; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${chip} min-h-11 gap-1.5 font-extrabold`}><Icon name="plus" size={18} /> {label}</button>
      {open && <Dialog title={title} onClose={close}>{children(close)}</Dialog>}
    </>
  );
}

"use client";

import { X } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useRef, type ReactNode } from "react";
import { Z } from "@/lib/layers";

/**
 * Panel dialog. Same bevel silhouette as the buttons, frost edge, scrimmed
 * backdrop. Escape closes, focus moves in on open and returns on close.
 */
export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    returnTo.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      returnTo.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="layer grid place-items-center"
      style={{ zIndex: Z.modal, pointerEvents: "auto" }}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink-950/78 backdrop-blur-[3px] motion-safe:animate-[fade-in_240ms_ease-out]"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="bevel relative w-1180 bg-ink-900/95 frost-edge outline-none motion-safe:animate-[panel-in_360ms_cubic-bezier(0.3,0,0.2,1)]"
      >
        <div className="flex items-start justify-between gap-32 px-64 pt-52 pb-24">
          <h2 className="font-display text-head italic leading-[1.1] text-paper">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="bevel-sm -mt-4 grid size-56 shrink-0 place-items-center bg-ink-800/70 text-paper-dim transition-colors hover:bg-ink-700/70 hover:text-accent"
          >
            <X size={24} weight="bold" />
          </button>
        </div>

        <div className="mx-64 h-px bg-gradient-to-r from-accent/55 via-accent/18 to-transparent" />

        <div className="relative">
          <div className="scroll-panel max-h-560 overflow-y-auto px-64 py-40">{children}</div>
          {/* Says "there is more below" without a scrollbar. */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink-900 to-transparent"
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
}

"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "ghost";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  children: ReactNode;
};

/**
 * The one button in this project.
 *
 * Shape comes from the shared `.bevel` clip path, so it is the same cut corner
 * as every panel and the progress bar. There is no second radius language here.
 *
 * Contrast: the primary sits on the accent at 13.5:1, the ghost carries its own
 * scrim so it stays above 6:1 even where the key visual goes bright behind it.
 */
export function Button({ variant = "primary", className = "", children, ...rest }: Props) {
  const base =
    "bevel relative inline-flex items-center justify-center whitespace-nowrap " +
    "px-40 py-18 text-lead font-medium tracking-[0.02em] " +
    "transition-[transform,filter,background-color] duration-200 " +
    "active:translate-y-1 disabled:cursor-not-allowed disabled:opacity-45";

  const skin =
    variant === "primary"
      ? "bg-accent text-ink-950 hover:brightness-110 " +
        "shadow-[0_0_0.5rem_color-mix(in_oklab,var(--color-accent)_38%,transparent)]"
      : "bg-ink-900/88 text-paper frost-edge hover:bg-ink-800/92";

  return (
    <button type="button" className={`${base} ${skin} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/** Square chrome button for the top bar. Same bevel family, smaller cut. */
export function IconButton({
  label,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={
        "bevel-sm grid size-72 place-items-center bg-ink-950/72 text-paper " +
        "frost-edge transition-colors duration-200 " +
        "hover:bg-ink-800/75 hover:text-accent active:translate-y-1 " +
        className
      }
      {...rest}
    >
      {children}
    </button>
  );
}

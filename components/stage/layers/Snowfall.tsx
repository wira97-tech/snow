"use client";

import { useEffect, useRef } from "react";
import { Z } from "@/lib/layers";

type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  drift: number;
  phase: number;
  alpha: number;
};

/**
 * Ambient snow.
 *
 * A canvas rather than DOM nodes, because 140 animated elements is 140 things
 * the compositor has to think about. Nothing here touches React state: the loop
 * owns its own array and the component never re-renders.
 */
export function Snowfall({ active, reduced }: { active: boolean; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    /* No loop while the layer is invisible. An idle rAF drawing 140 invisible
       circles is a real cost on a page that already asks a lot of the
       compositor. */
    if (!canvas || reduced || !active) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let flakes: Flake[] = [];
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.round((width * height) / 15000);
      flakes = Array.from({ length: count }, () => spawn(true));
    };

    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -12,
      r: 0.6 + Math.random() * 2.4,
      vy: 12 + Math.random() * 34,
      drift: 8 + Math.random() * 26,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.55,
    });

    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#eaf6ff";

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt * 0.8;
        const x = f.x + Math.sin(f.phase) * f.drift;

        if (f.y - f.r > height) flakes[i] = spawn(false);

        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [active, reduced]);

  return (
    <canvas
      ref={ref}
      className="layer transition-opacity duration-1000"
      style={{ zIndex: Z.weather, opacity: active && !reduced ? 0.75 : 0 }}
      aria-hidden
    />
  );
}

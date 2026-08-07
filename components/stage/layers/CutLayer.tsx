"use client";

import { useEffect, useRef } from "react";
import { Z } from "@/lib/layers";

type Streak = {
  /** start, control and end of a quadratic bezier, in unit space */
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  ex: number;
  ey: number;
  delay: number;
  len: number;
  width: number;
  alpha: number;
};

/**
 * The cut.
 *
 * One second of speed lines plus a fill, and it does more work than any other
 * second on the page: it hides the fact that two entirely different
 * compositions just swapped.
 *
 * The reference builds this with a GPU particle material configured
 * `size: [10, 500]`, which is not a dot, it is a streak. Positions come from a
 * bezier evaluated in the vertex shader from a single `time` uniform. Same
 * model here, evaluated on a 2D canvas from a single `--streak` variable.
 */
export function CutLayer({ active, reduced }: { active: boolean; reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced || !active) return;

    const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    const rand = (a: number, b: number) => a + Math.random() * (b - a);

    /* Travel is upper right to lower left with a ±30 degree spread, matching
       the reference's `rotMin / rotMax` and start / end volumes. */
    const streaks: Streak[] = Array.from({ length: 46 }, () => {
      const sx = rand(0.72, 1.5);
      const sy = rand(-0.45, 0.42);
      const ex = rand(-0.5, 0.28);
      const ey = rand(0.6, 1.5);
      return {
        sx,
        sy,
        ex,
        ey,
        cx: (sx + ex) / 2 + rand(-0.16, 0.16),
        cy: (sy + ey) / 2 + rand(-0.12, 0.12),
        delay: rand(0, 0.42),
        len: rand(0.1, 0.44),
        width: rand(0.9, 3.4),
        alpha: rand(0.25, 1),
      };
    });

    /* Three quarter resolution. These are soft glowing streaks on screen for
       one second; nobody is going to audit their edges, and it is a third of
       the fill cost. */
    const RESOLUTION = 0.75;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * RESOLUTION));
      canvas.height = Math.max(1, Math.floor(height * RESOLUTION));
      ctx.setTransform(RESOLUTION, 0, 0, RESOLUTION, 0, 0);
    };

    const at = (s: Streak, t: number) => {
      const inv = 1 - t;
      return {
        x: (inv * inv * s.sx + 2 * inv * t * s.cx + t * t * s.ex) * width,
        y: (inv * inv * s.sy + 2 * inv * t * s.cy + t * t * s.ey) * height,
      };
    };

    const frame = () => {
      /* One style read per frame.

         The variable lives on the canvas itself, so reading it back does not
         drag the rest of the document into a style recalculation. The loop is
         still gated on `active`: it exists for about 1.1s per cut. */
      const progress = Number.parseFloat(
        getComputedStyle(canvas).getPropertyValue("--streak"),
      );

      ctx.clearRect(0, 0, width, height);

      if (Number.isFinite(progress) && progress > 0) {
        ctx.lineCap = "round";
        for (const s of streaks) {
          const t = (progress - s.delay) / (1 - s.delay);
          if (t <= 0 || t >= 1) continue;

          const head = at(s, t);
          const tail = at(s, Math.max(t - s.len, 0));

          const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
          grad.addColorStop(0, "rgba(127, 227, 255, 0)");
          grad.addColorStop(0.55, `rgba(186, 240, 255, ${0.5 * s.alpha})`);
          grad.addColorStop(1, `rgba(255, 255, 255, ${0.92 * s.alpha})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = s.width;
          ctx.beginPath();
          ctx.moveTo(tail.x, tail.y);
          ctx.lineTo(head.x, head.y);
          ctx.stroke();
        }
      }

      raf = requestAnimationFrame(frame);
    };

    resize();
    raf = requestAnimationFrame(frame);

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, reduced]);

  return (
    <div className="layer" style={{ zIndex: Z.cut }} aria-hidden>
      <canvas
        ref={canvasRef}
        className="layer streak-canvas"
      />
      <div className="layer cut-fill" />
    </div>
  );
}

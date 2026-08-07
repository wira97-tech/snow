"use client";

import { useEffect, useRef, useState } from "react";
import { Z } from "@/lib/layers";

/**
 * Live frame monitor, behind the `#perf` hash.
 *
 * This exists because performance on this page is a property of the machine, not
 * of the code. Every layer here is affordable on some GPUs and not on others,
 * and measuring it anywhere except the machine that feels slow is guesswork.
 *
 * Each toggle disables one candidate. Flip them one at a time and watch the
 * numbers: whichever one moves them is the answer.
 */

type Layer = { key: string; label: string; selector: string };

const LAYERS: Layer[] = [
  { key: "snow", label: "Snow canvas", selector: ".snow-canvas" },
  { key: "aurora", label: "Aurora (animated)", selector: ".aurora" },
  { key: "kv", label: "Key visual", selector: ".kv" },
  { key: "soft", label: "Soft plate", selector: ".kv-soft" },
  { key: "spot", label: "Key light", selector: ".spotlight" },
  { key: "grade", label: "Vignette + scrims", selector: ".vignette, .scrim-side, .scrim-bottom" },
];

export function PerfPanel() {
  const [on, setOn] = useState(false);
  const [fps, setFps] = useState({ now: 0, worst: 0, over: 0 });
  const [off, setOff] = useState<Record<string, boolean>>({});
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const check = () => setOn(window.location.hash === "#perf");
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, []);

  useEffect(() => {
    if (!on) return;

    let raf = 0;
    let last = performance.now();
    let worst = 0;
    let over = 0;
    const window60: number[] = [];

    const tick = (t: number) => {
      const dt = t - last;
      last = t;
      if (dt < 1000) {
        window60.push(dt);
        if (window60.length > 60) window60.shift();
        if (dt > worst) worst = dt;
        if (dt > 20) over += 1;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const id = setInterval(() => {
      if (!window60.length) return;
      const sorted = [...window60].sort((a, b) => a - b);
      setFps({
        now: Math.round(1000 / sorted[Math.floor(sorted.length / 2)]),
        worst: Math.round(worst),
        over,
      });
    }, 400);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(id);
    };
  }, [on]);

  const toggle = (layer: Layer) => {
    const next = !off[layer.key];
    setOff((prev) => ({ ...prev, [layer.key]: next }));
    document
      .querySelectorAll<HTMLElement>(layer.selector)
      .forEach((el) => (el.style.display = next ? "none" : ""));
  };

  const reset = () => {
    LAYERS.forEach((l) =>
      document
        .querySelectorAll<HTMLElement>(l.selector)
        .forEach((el) => (el.style.display = "")),
    );
    setOff({});
  };

  if (!on) return null;

  const good = fps.now >= 55;

  return (
    <div
      ref={box}
      className="fixed left-4 top-4 w-[260px] rounded-md border border-white/15 bg-black/85 p-3 font-mono text-[12px] leading-tight text-white shadow-lg"
      style={{ zIndex: Z.toast + 10, pointerEvents: "auto" }}
    >
      <div className="flex items-baseline justify-between">
        <span className={good ? "text-emerald-400" : "text-red-400"}>
          {fps.now} fps
        </span>
        <span className="text-white/50">
          worst {fps.worst}ms · {fps.over} slow
        </span>
      </div>

      <div className="mt-2 border-t border-white/10 pt-2">
        {LAYERS.map((l) => (
          <button
            key={l.key}
            type="button"
            onClick={() => toggle(l)}
            className="flex w-full items-center gap-2 py-[3px] text-left hover:text-cyan-300"
          >
            <span className="w-3">{off[l.key] ? " " : "x"}</span>
            <span className={off[l.key] ? "text-white/35 line-through" : ""}>
              {l.label}
            </span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={reset}
        className="mt-2 w-full border-t border-white/10 pt-2 text-left text-white/50 hover:text-white"
      >
        reset all
      </button>
    </div>
  );
}

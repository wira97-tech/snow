"use client";

import { gsap } from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import { Backdrop, Grade, KeyVisual } from "./layers/Backdrop";
import { CutLayer } from "./layers/CutLayer";
import { Snowfall } from "./layers/Snowfall";
import { ChapterScene } from "./scenes/ChapterScene";
import { IndexScene } from "./scenes/IndexScene";
import { LoadingScene } from "./scenes/LoadingScene";
import { ClosingScene } from "./scenes/ClosingScene";
import {
  CUT_RANGES,
  INDEX_RANGES,
  LOADING_RANGES,
  CLOSING_RANGES,
} from "./engine/clips";
import { FPS } from "./engine/types";
import { audio } from "./engine/audio";
import { usePrefersReducedMotion, useEngine } from "./engine/useEngine";
import { Modal } from "@/components/ui/Modal";
import { PerfPanel } from "@/components/ui/PerfPanel";
import { TopBar, LegalFooter } from "@/components/ui/Chrome";
import {
  CHAPTERS,
  EVENT,
  MUSIC,
  NEUTRAL_FRAMING,
  ABOUT,
} from "@/lib/content";
import { Z } from "@/lib/layers";
import { pickKeyVisual, runPreload } from "@/lib/preload";

type SceneName = "loading" | "index" | "chapter" | "closing";

const UI_FADE_MS = 300; // must match .ui-fade in globals.css

/** Frames the index clip holds its fill opaque before the artwork starts to show. */
const FILL_HOLD = 8;

/** How long the speed-line wipe lasts. */
const CUT_MS = ((CUT_RANGES.in[1] - CUT_RANGES.in[0]) / FPS) * 1000;

/**
 * The shape of a music swap, in seconds: the outgoing theme leaves over `out`,
 * the incoming one arrives over `into`, starting `hold` in.
 *
 * Both of these are read off the animation rather than chosen. A walk between
 * two of the six is a rack focus — the frame reaches its softest at frame 26 of
 * the hundred frame move and has resolved by frame 84 — so the themes change
 * hands in the blur, where there is nothing to look at and the swap cannot be
 * caught happening. Transitions that go through the speed-line cut instead hide
 * it behind the wipe, which is longer, so they get a longer fade.
 */
const WALK_SWAP = { out: 26 / FPS, hold: 26 / FPS, into: (84 - 26) / FPS };
const CUT_SWAP = { out: 0.9, hold: (UI_FADE_MS + CUT_MS * 0.82) / 1000, into: 1.5 };

/**
 * Click to first visible frame of the artwork, in milliseconds.
 *
 * The title retiring, then the wipe, then the frames above: 68 in all. The
 * entrance audio climbs for exactly this long, so if any of those three ranges
 * is retimed, this has to move with them.
 */
const BUILD_MS =
  ((LOADING_RANGES.out[1] - LOADING_RANGES.out[0] + (CUT_RANGES.in[1] - CUT_RANGES.in[0]) + FILL_HOLD) /
    FPS) *
  1000;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const nextPaint = () =>
  new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

export default function Stage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const engine = useEngine(rootRef, reduced);

  const [scene, setScene] = useState<SceneName>("loading");
  const [chapterIdx, setChapterIdx] = useState(0);
  const [keyVisual, setKeyVisual] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [hideUi, setHideUi] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [cutActive, setCutActive] = useState(false);

  /* One transition at a time. The reference throws outright if a second
     transition is requested mid-flight; swallowing it is friendlier and just as
     effective at stopping a double click from desynchronising the stage. */
  const busy = useRef(false);
  const [busyState, setBusyState] = useState(false);

  const guard = useCallback(async (run: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setBusyState(true);
    try {
      await run();
    } finally {
      busy.current = false;
      setBusyState(false);
    }
  }, []);

  /* The streak canvas only exists while a cut is running. Its loop reads a
     custom property back every frame, which is fine for the second a cut lasts
     and unaffordable as a permanent fixture. */
  const playCut = useCallback(async () => {
    setCutActive(true);
    await nextPaint();
    await engine.play("cut", CUT_RANGES.in);
    setCutActive(false);
  }, [engine]);

  /* ---------------------------------------------------------------------
     Jump targets and the debug hook.

     `#at=index`, `#at=chapter3`, `#at=closing`, `#at=rules` land straight on a
     settled scene with no transition, which is how you review a composition
     without sitting through four seconds of camera work every time. `#debug`
     exposes the seek so any frame of any clip can be parked and looked at; the
     reference ships the same idea as `window.isDebug`.

         __stage.seek('index', 92)
         __stage.scene('chapter'); __stage.chapter(3)

     This is deliberately split in two. Applying a jump needs three things to
     have happened: the hash parsed, the target scene committed by React, and
     the key visual plates mounted. The first pass sets React state; the second
     runs on a later commit, once those elements actually exist. Earlier
     versions tried to bridge the gap with a microtask and then with rAF, and
     both landed on elements that were not there yet.
     ------------------------------------------------------------------- */
  const jump = useRef<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    const at = hash.startsWith("#at=") ? hash.slice(4) : null;

    if (at) {
      /* eslint-disable react-hooks/set-state-in-effect -- One-shot jump on
         mount for a QA affordance that is not reachable by normal navigation.
         It has to run after mount: reading the hash during render would
         desynchronise the server and client trees. */
      jump.current = at;
      setHideUi(false);

      if (at.startsWith("chapter")) {
        const n = Math.max(1, Math.min(CHAPTERS.length, Number(at.slice(7)) || 1));
        setChapterIdx(n - 1);
        setScene("chapter");
      } else if (at === "closing" || at === "rules") {
        setScene("closing");
        if (at === "rules") setRulesOpen(true);
      } else {
        setScene("index");
      }
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }

    if (hash !== "#debug") return;

    const api = {
      seek: (clip: Parameters<typeof engine.seek>[0], frame: number) =>
        engine.seek(clip, frame),
      set: engine.set,
      scene: (name: SceneName) => setScene(name),
      chapter: (n: number) =>
        setChapterIdx(Math.max(0, Math.min(CHAPTERS.length - 1, n - 1))),
      ui: (visible: boolean) => setHideUi(!visible),
      framings: CHAPTERS.map((c) => c.framing),
    };
    (window as unknown as { __stage?: typeof api }).__stage = api;

    return () => {
      delete (window as unknown as { __stage?: typeof api }).__stage;
    };
  }, [engine]);

  useEffect(() => {
    const at = jump.current;
    if (!at || !keyVisual) return;

    const wanted =
      at.startsWith("chapter") ? "chapter" : at === "index" ? "index" : "closing";
    if (scene !== wanted) return;

    jump.current = null;

    /* Written out rather than parked off another clip. An earlier version
       seeked the index timeline to borrow its settled state, which raced with
       the timelines being built and intermittently left a correct camera over
       an invisible key visual. A jump target should state what it wants. */
    const settled: [string, string, string | number][] = [
      [".cut-fill", "opacity", 0],
      [".kv", "opacity", 1],
      [".kv-soft", "opacity", 0],
      [".aurora", "opacity", 0.62],
    ];

    if (wanted === "index") {
      engine.set([
        ...settled,
        [".kv-cam", "scale", 1],
        [".kv-cam", "x", 0],
        [".kv-cam", "y", 0],
        [".spotlight", "opacity", 0],
        [".scene-orn", "opacity", 1],
        [".scene-cta", "opacity", 1],
        [".scrim-side", "opacity", 1],
        [".scrim-bottom", "opacity", 1],
      ]);
      return;
    }

    if (wanted === "chapter") {
      const f = CHAPTERS[chapterIdx].framing;
      engine.set([
        ...settled,
        [".kv-cam", "x", `${f.x / 100}rem`],
        [".kv-cam", "y", `${f.y / 100}rem`],
        [".kv-cam", "scale", f.scale],
        [".spotlight", "--sx", f.spotX],
        [".spotlight", "--sy", f.spotY],
        [".spotlight", "opacity", 1],
        [".aurora", "--hue", f.hue],
        [".chapter-copy", "opacity", 1],
        [".chapter-copy", "y", 0],
        [".scrim-side", "--flip", f.flip],
        [".scrim-side", "opacity", 1],
      ]);
      return;
    }

    engine.set([
      ...settled,
      [".kv-cam", "scale", 1.02],
      [".kv-soft", "opacity", 0.76],
      [".spotlight", "opacity", 0],
      [".panel", "opacity", 1],
      [".panel", "y", 0],
    ]);
  }, [engine, keyVisual, scene, chapterIdx]);

  /* ---------------------------------------------------------------------
     Preload. Real bytes, smoothed on the way to the real number so the bar
     glides instead of stepping. The displayed value never leads the truth.
     ------------------------------------------------------------------- */
  useEffect(() => {
    let cancelled = false;
    const shown = { value: 0 };

    (async () => {
      const url = await pickKeyVisual();
      if (cancelled) return;
      setKeyVisual(url);

      await runPreload(url, (ratio) => {
        if (cancelled) return;
        gsap.to(shown, {
          value: ratio,
          duration: 0.55,
          ease: "power2.out",
          overwrite: true,
          onUpdate: () => setProgress(shown.value),
        });
      });

      /* `ready` means the bar has visibly arrived at 100, not that the bytes
         have. Firing the slogan beat off the raw completion would swap the
         copy while the number was still counting up. */
      if (cancelled) return;
      gsap.to(shown, {
        value: 1,
        duration: 0.4,
        ease: "power2.out",
        overwrite: true,
        onUpdate: () => setProgress(shown.value),
        onComplete: () => {
          if (!cancelled) setReady(true);
        },
      });
    })();

    return () => {
      cancelled = true;
      gsap.killTweensOf(shown);
    };
  }, []);

  /* Beat one: the crest, the rule, the bar, the line under it. */
  useEffect(() => {
    void engine.play("loading", LOADING_RANGES.in).then(() => setOpened(true));
  }, [engine]);

  /* Start buffering the entrance track behind the title beat. It is 4.5 MB and
     it has to be ready for a click that could come at any moment. */
  useEffect(() => {
    if (!ready) return;
    audio.prime(MUSIC.hall);
  }, [ready]);

  /* Beat two: the crest retires and the wordmark arrives.
   *
   * Gated on the opening beat having finished, not only on the bytes. Over a
   * real network the download is the slow part and this never matters; on
   * localhost the assets land in under a second and the first beat would be
   * skipped entirely, which is both a worse arrival and impossible to review.
   * The floor is the choreography's own length, not an invented delay. */
  useEffect(() => {
    if (!ready || !opened) return;
    void engine.play("loading", LOADING_RANGES.banner);
  }, [ready, opened, engine]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  /* ---------------------------------------------------------------------
     Transitions.

     Every one of these follows the same three beats the reference uses:
     hide the DOM chrome, wait out its CSS fade, then move the stage. HTML
     does not travel with a camera, so it has to be gone before the camera
     starts.
     ------------------------------------------------------------------- */

  const enterHall = () =>
    guard(async () => {
      setHideUi(true);
      /* Muffled, as though the hall is still shut. This click is also the
         gesture that unlocks audio at all, which is why nothing has played
         before now. */
      audio.enter(MUSIC.hall);
      audio.brace(BUILD_MS / 1000);

      await engine.play("loading", LOADING_RANGES.out);
      await playCut();

      setScene("index");
      await nextPaint();

      /* The doors open on the same frames the artwork does. The index clip
         holds its fill opaque for 8 frames before it starts to clear, so the
         sweep is timed to land with the reveal rather than near it. */
      const doors = setTimeout(() => audio.open(1.7), (FILL_HOLD / 30) * 1000);

      try {
        await engine.play("index", INDEX_RANGES.in);
      } finally {
        clearTimeout(doors);
      }
      /* A megabyte of lead on the first theme, taken while the index is being
         read rather than during the transition that needs it. */
      audio.prime(CHAPTERS[0].track);
      setHideUi(false);
    });

  const beginAudience = () =>
    guard(async () => {
      setHideUi(true);
      /* The hall's theme leaves with the hall. */
      audio.swap(CHAPTERS[0].track, CUT_SWAP);
      await wait(UI_FADE_MS);
      await engine.play("index", INDEX_RANGES.out);
      await playCut();

      setChapterIdx(0);
      setScene("chapter");
      await nextPaint();

      await engine.playChapter(NEUTRAL_FRAMING, CHAPTERS[0].framing, "enter");
      audio.prime(CHAPTERS[1].track);
      setHideUi(false);
    });

  const advanceChapter = () =>
    guard(async () => {
      const from = CHAPTERS[chapterIdx];

      if (chapterIdx >= CHAPTERS.length - 1) {
        await closeAudience();
        return;
      }

      const to = CHAPTERS[chapterIdx + 1];
      /* Theme and caption change hands on the same frames, because they are the
         same event: the frame is at its softest at 26 and back by 84. */
      audio.swap(to.track, reduced ? { out: 0.2, hold: 0.2, into: 0.4 } : WALK_SWAP);
      /* The caption swaps at frame 26, while the light is still travelling and
         the frame is at its softest. Nothing is visible to swap. */
      const swap = setTimeout(() => setChapterIdx((i) => i + 1), reduced ? 0 : 866);
      try {
        await engine.playChapter(from.framing, to.framing, "move");
      } finally {
        clearTimeout(swap);
        setChapterIdx(chapterIdx + 1);
      }
      /* One person of lead. Whoever is on screen buys the next one's bytes. */
      const after = CHAPTERS[chapterIdx + 2];
      if (after) audio.prime(after.track);
    });

  const closeAudience = async () => {
    setHideUi(true);
    /* Back to the hall's theme for the closing card. */
    audio.swap(MUSIC.hall, CUT_SWAP);
    await wait(UI_FADE_MS);
    await playCut();

    setScene("closing");
    engine.set([[".spotlight", "opacity", 0]]);
    await nextPaint();

    await engine.play("closing", CLOSING_RANGES.in);
    setHideUi(false);
  };

  const skipAudience = () => guard(closeAudience);

  /** Straight back to the first of the six, from the closing card. */
  const walkAgain = () =>
    guard(async () => {
      setHideUi(true);
      audio.swap(CHAPTERS[0].track, CUT_SWAP);
      await wait(UI_FADE_MS);
      await engine.play("closing", CLOSING_RANGES.out);
      await playCut();

      setChapterIdx(0);
      setScene("chapter");
      await nextPaint();

      await engine.playChapter(NEUTRAL_FRAMING, CHAPTERS[0].framing, "enter");
      audio.prime(CHAPTERS[1].track);
      setHideUi(false);
    });

  const backToHall = () =>
    guard(async () => {
      setHideUi(true);
      audio.swap(MUSIC.hall, CUT_SWAP);
      await wait(UI_FADE_MS);

      if (scene === "closing") await engine.play("closing", CLOSING_RANGES.out);
      await playCut();

      setScene("index");
      engine.set([
        [".spotlight", "opacity", 0],
        [".kv-cam", "x", 0],
        [".kv-cam", "y", 0],
        [".aurora", "--hue", 188],
        [".scrim-side", "opacity", 0],
      ]);
      await nextPaint();

      await engine.play("index", INDEX_RANGES.in);
      setHideUi(false);
    });

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    audio.setEnabled(next);
    if (next) audio.play("page");
  };

  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: EVENT.seoTitle, text: EVENT.seoDescription, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setToast("Link copied.");
    } catch {
      setToast("Could not open the share sheet. Copy the address bar instead.");
    }
  };

  return (
    <div ref={rootRef} className="fixed inset-0 overflow-hidden bg-ink-950">
      <Backdrop />
      <KeyVisual src={keyVisual} softSrc="/kv/hero-soft.webp" alt="Six members of the Winter Court before the ice palace" />
      <Grade />
      <Snowfall active={scene !== "loading"} reduced={reduced} />

      {scene === "loading" ? (
        <LoadingScene progress={progress} complete={ready} onContinue={enterHall} />
      ) : null}

      {scene === "index" ? <IndexScene onBegin={beginAudience} /> : null}

      {scene === "chapter" ? (
        <ChapterScene
          chapter={CHAPTERS[chapterIdx]}
          onAdvance={advanceChapter}
          onSkip={skipAudience}
          busy={busyState}
        />
      ) : null}

      {scene === "closing" ? (
        <ClosingScene onAgain={walkAgain} onHall={backToHall} onShare={share} />
      ) : null}

      <TopBar
        hidden={hideUi}
        soundOn={soundOn}
        canGoBack={scene === "chapter" || scene === "closing"}
        onSound={toggleSound}
        onRules={() => setRulesOpen(true)}
        onShare={share}
        onBack={backToHall}
      />
      <LegalFooter hidden={hideUi} />

      <CutLayer active={cutActive} reduced={reduced} />

      <PerfPanel />

      <Modal open={rulesOpen} title={ABOUT.title} onClose={() => setRulesOpen(false)}>
        <div className="flex flex-col gap-32">
          {ABOUT.body.map((block) => (
            <section key={block.heading}>
              <h3 className="text-lead text-accent">{block.heading}</h3>
              <ul className="mt-12 flex flex-col gap-8">
                {block.lines.map((line) => (
                  <li key={line} className="text-body leading-relaxed text-paper-dim">
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Modal>

      {toast ? (
        <div
          role="status"
          className="bevel-sm absolute bottom-96 left-1/2 -translate-x-1/2 bg-ink-900/95 px-32 py-16 text-body text-paper frost-edge motion-safe:animate-[panel-in_320ms_cubic-bezier(0.3,0,0.2,1)]"
          style={{ zIndex: Z.toast }}
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

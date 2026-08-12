# The Winter Court Awaits

A profile page for six people, built as a working port of the architecture
HoYoverse uses for its Genshin event pages. Next.js 16, React 19, Tailwind v4,
GSAP.

```bash
npm run dev
npm run build && npm start
```

---

## What this is

Not a landing page, and not a game event either. A **fixed 1920 x 1080 stage**
with a scene machine, four authored timelines, and a key visual treated as a set
rather than as a background. It is a profile page for six people, dressed as a
winter court: you walk an audience, meet each of them, and get the full list at
the end.

There is no pre-registration, no reward table and no countdown. Nothing here
asks the visitor for anything.

Scene flow:

```
LOADING ─┬─ crest, bar, one line
         └─ wordmark, "click anywhere"
              │
              ▼
           INDEX ──begin──▶ CHAPTER 1..6 ──▶ CLOSING
              ▲                                 │
              └────────back to the hall─────────┘
```

The loading screen has two beats and the wordmark is deliberately absent from
the first. A loading screen that already shows you the title has nothing left to
give you when it finishes. The second beat has no button: the frame is the
target, which is both a bigger hit area and honest about there being exactly one
thing to do.

---

## The five things worth reading the code for

### 1. The stage unit

`app/globals.css`

```css
html { font-size: min(calc(100vw / 19.2), calc(100dvh / 10.8)); }
@theme { --spacing: 0.01rem; }
```

`1rem = 100 design px`, and one Tailwind spacing step is one design pixel. So
`w-449 h-86` is literally 449 x 86 at 1920 x 1080, and it scales to any viewport
without a single media query. There are none in this project.

`min()` makes the stage *contain* itself, so the composition is never cropped.

This started life as a `--u` custom property, which is how the reference does it.
That was a mistake on the web: every sizing utility on every element then
resolves a nested `calc()` through an inherited custom property, and the engine
writes custom properties on the stage root on every frame of a transition. A
custom property write invalidates inherited style for the whole subtree, so each
frame re-resolved all of them. `rem` is resolved once against the root font size.

**Trade-off:** overriding the root font size means the browser's own font-size
preference no longer scales this page. That is inherent to a fixed-stage
composition, and it is why there is a full text alternative under `<noscript>`.

### 2. Timelines are data, not code

`components/stage/engine/clips.ts`

A clip is a list of tracks; a track is a target, a property and a list of
segments; a segment is two keyframes and an easing curve.

```ts
{
  target: ".kv-soft",
  prop: "opacity",
  at: 20,
  segments: [
    { start: 0,   end: 46,  from: 1, to: 0, ease: E.arrive },
    { start: 46,  end: 116, from: 0, to: 0, ease: E.linear },
    { start: 116, end: 146, from: 0, to: 1, ease: E.inOut  },
  ],
}
```

The reference resolves paths like `kv_eff.material.uniforms.blur.value` against a
Three.js scene graph and hands them to a shader. There is no shader here, so a
track points at a DOM element and animates a property the compositor can carry on
its own. Only `opacity`, `scale`, `x` and `y` appear in the whole file.

The easing curves are the literal cubic-bezier control points from the
reference's timeline JSON (`cubic(0.5,0,0.5,1)`, `cubic(0.2775,0,0.75,0.5)`),
resolved to GSAP `CustomEase`. They come out of an animator's graph editor, which
is why the motion does not read like a CSS preset.

Timelines are built per play rather than once at mount, because scenes come and
go and a selector captured at mount would be holding a detached node by the time
it mattered.

### 3. A transition is a window into a clip

`components/stage/engine/player.ts`

```ts
INDEX_RANGES = { in: [0, 120], out: [130, 171] }
playRange(tl, range) // tl.tweenFromTo(from/30, to/30)
```

`transitionIn` and `transitionOut` are the same 171-frame shot viewed through two
different windows. The exit is a free, exact mirror of the entrance, and the
animator sees one continuous move rather than two disconnected halves. This is
the single most useful idea in the reference.

### 4. Overlap is the whole trick

The `index` clip, ported frame for frame:

```
frame   0    20   40   60   80   100  120
        |----|----|----|----|----|----|
cut holds ████
cut clears    ██████████
key visual     ██████
focus + grade     ████████████████
ornaments              ███████████████
button                            ██████
```

Nothing waits for the thing before it to finish. The frame never sits still for
four seconds. Same principle as overlapping action in character animation,
applied to interface.

Note the first two rows. The fill holds fully opaque for eight frames after the
scene swaps, so the composition underneath is exchanged behind a solid frame and
the key visual is only ever seen emerging from it. Reveal the artwork any earlier
and the click stops feeling like it caused anything.

### 5. The rack focus and the grade are one bitmap

`components/stage/layers/Backdrop.tsx`

The key visual is two copies of the same artwork:

| plate | what it is |
|---|---|
| `kv-sharp` | full resolution, untouched |
| `kv-soft` | 480 x 270, pre-blurred **and pre-graded**, 6 KB |

The grade is baked into the soft plate's pixels at build time, using the exact
transfer functions CSS would apply:

```js
const c = 0.62;                                  // contrast(0.62)
sharp(src).resize(480, 270)
  .linear(c, 127.5 * (1 - c))
  .modulate({ saturation: 0.32, brightness: 1.12 })
  .blur(2)
```

So fading one plate out resolves the defocus **and** the colour grade in a single
opacity tween, which is what the reference spends a blur uniform and a `colorCSB`
uniform on. There is no `filter` and no `mask-image` on the key visual at all.

This took three tries and the middle one is the instructive failure. Version one
animated `filter` and `mask-image` directly, which re-rasterised two million
pixels per frame. Version two fixed that with four plates carrying static filters
and static masks, which composited beautifully and then ran the GPU out of
texture memory: filters and masks each force their own render surface, and a page
holding a dozen full-screen surfaces stops being a compositing problem and starts
being a memory one. On a weaker machine Chrome gives up and falls back to
software, and the page goes **unresponsive**.

Fast is not the same as cheap. Version three is both.

---

## The entrance

`components/stage/engine/audio.ts`

One click separates the title beat from the artwork, and 68 frames separate the
click from the first pixel of it. That gap is not dead air to be covered — it is
the length of a climb, and the audio is written to it:

| ms after the click | picture | sound |
|---|---|---|
| 0 | title retires | track starts, lowpass at 340 Hz — behind a shut door |
| 867 | the wipe | whoosh; the riser is halfway up |
| 2117 | fill holds opaque | riser peaks, noise at 5.4 kHz, track ducks to a tenth |
| 2237 | *(still opaque)* | **the hole** — everything to silence |
| 2352 | the fill starts to clear | sub impact, and the lowpass sweeps to 20 kHz |
| 4052 | artwork fully out | track settles at its running level |

The hole is the part that matters. A riser that runs straight into the reveal
is merely loud; 115 ms of nothing first drops the room out from under the
listener, and the picture arrives into the silence. Measured on this machine the
impact fires at 2352 ms and the key visual crosses zero opacity at ~2360 ms.

Three things make this survive contact with a slow machine:

- `BUILD_MS` in `Stage.tsx` is **derived** from the three ranges it spans, so
  retiming any of them moves the audio with it.
- The hole is scheduled from the click, but `open()` cancels whatever is pending
  when the reveal actually happens. Running late only widens the hole; running
  early cancels it outright. Both are musical.
- A limiter sits on the bus. The track, the riser and the impact deliberately
  collide on one beat and sum past full scale; without it the biggest moment on
  the page is the one that crackles.

**Nothing exists before the click.** `armed` gates the whole module. A context
built without a gesture is suspended, and a suspended context does not advance
its clock — it accepts a schedule, freezes at zero, then resumes seconds of
stage time later with every ramp already in the past. The loading beat chimes at
frame 60, which is before the only gesture the page has, so it was doing exactly
that until the gate went in.

### Everyone has a theme

The hall has a track and so does each of the six, and the walk between two
people is where they change hands. That swap is not timed by ear. A move is a
rack focus — the frame reaches its softest at frame 26 of the hundred and has
resolved by frame 84 — so the outgoing theme leaves into the blur over those
first 26 frames and the incoming one arrives across the 58 that resolve it.
`WALK_SWAP` is written as those frame numbers rather than as seconds, because
that is what they are. Transitions that pass through the speed-line wipe hide
the swap behind it instead, and get a longer fade.

Through the middle of every swap the shared lowpass half closes, so two tracks
are never both wide open at once. That is what makes it read as one gesture
rather than two faders, and it is the same filter the entrance sweeps.

The chain has one knob per job, which is the only reason a crossfade, a filter
sweep and the entrance hole can all be in flight without fighting:

```
<audio> -> source -> trackGain -> musicLowpass -> musicBus -> bus -> limiter
                     crossfade    the door        music       mute
                     only         and the swap    level       reaches all
```

Cues bypass the music chain and join at `bus`, so they always sit on top.

**Twelve megabytes are never fetched at once.** Each track is primed one step
before it is wanted: the hall behind the title beat, the first of the six while
the index is being read, and each subsequent one while the previous person is on
screen. About a megabyte of lead, taken during seconds when nobody is waiting.
Whoever is on screen buys the next one's bytes.

---

## Layout notes

**The key light lives inside the picture.** Each person is stored as the
coordinates of their face on the 1920 x 1080 artwork, read against a 50 pixel
grid rather than estimated, and handed to the light unchanged. That only works
because `.kv-frame` gives the light the artwork's own rect, and a second element
carrying the `kv-cam` class gives it the artwork's own camera. The engine
resolves targets with `querySelectorAll`, so one camera track drives both copies
and they cannot drift apart.

There is no conversion anywhere, which is the point. If the artwork is ever
replaced, those six pairs of numbers are the only thing that needs remeasuring.

**Caption side follows the key light.** The six of the court stand shoulder to
shoulder across the full width of the artwork, so a fixed caption column would
sit on top of whoever is being introduced for half the audience. The caption and
its scrim mirror to the opposite edge at the midpoint, during the frames where
the old caption has gone and the new one has not arrived. The swap is never seen.

**Scrims are tied to the copy they serve.** The artwork is brightest exactly
where the type sits. Each scrim is faded by the same track as the text above it,
so it arrives and leaves with the copy instead of sitting there as permanent
grime. One plate whose gradient angle flips edges while it sits at zero opacity,
so the repaint is never seen and never competes with a transition.

**The chrome hides before the camera moves.** Every transition is: hide the DOM
chrome, wait out its 300ms CSS fade, then move the stage. HTML does not travel
with a camera, so it has to be gone before the camera starts. `UI_FADE_MS` in
`Stage.tsx` must match `.ui-fade` in `globals.css`.

---

## Deliberate deviations from the reference

| Reference | Here | Why |
|---|---|---|
| Render-to-texture compositing in WebGL | Layered DOM with opacity | The RTT model is what makes scene crossfades one float. On the web the honest analogue is layered elements. Same mental model, no WebGL. |
| Camera baked out of Cinema 4D as per-frame FBX tracks | Generated per transition from data | Chapter framings are content, not a fixed authored path, so the clip has to be built per move. |
| CSS3DRenderer puts HTML inside the 3D scene | HTML is a flat layer above the stage | Without a real 3D scene there is nothing for the DOM to be embedded in. This is the one structural idea not ported. |
| 21 mp3 files, triggered on `setTimeout` offsets | Seven tracks, plus WebAudio synthesis for every cue | Cues cost nothing to ship and fire on timeline frames rather than wall-clock. The real files are music: one for the hall and one for each of the six. |
| 59 MB over 192 requests | ~500 KB, plus ~12 MB of music that streams | One key visual instead of 133 PNGs and 48 Spine skeletons. No track is fetched until a step before it is wanted, so none of it blocks anything. |

**Theme is locked to dark.** The stage is a full-bleed night-aurora key visual.
There is no light variant of the artwork, and inverting the chrome around it
would read as broken rather than as a light mode. `color-scheme: dark` is set at
the root and no section deviates from it.

---

## QA affordances

Not reachable by normal navigation.

```
/#at=index        settled index scene
/#at=chapter3     any chapter, 1 to 6
/#at=closing      settled closing card
/#at=rules        closing card with the about dialog open
/#debug           exposes window.__stage
/#perf            live fps and a toggle per layer
```

```js
__stage.seek("index", 92)   // park any clip on any frame
__stage.scene("chapter")
__stage.chapter(3)
```

`#at=` jumps are self-contained: they write the state they want rather than
parking another clip to borrow it.

---

## Performance

Two rules, and they pull in different directions:

1. **Every raster is produced once.** The engine only changes `opacity` and
   `transform`, so nothing repaints during a transition.
2. **Full-screen render surfaces are the budget.** Each `filter`, `mask-image`,
   `backdrop-filter` and `will-change` forces one, and they are resident for the
   whole session. Rule 1 is easy to satisfy by spending them; that is a trap.

Current count, measured live across all four scenes:

| | full-screen filters | masks | `will-change` | worst frame |
|---|---|---|---|---|
| v1, animated filter + mask | 5 | 2 | 3 | jank, then unresponsive |
| v2, static filters + masks | 5 | 2 | 3 | 150ms |
| v3, baked bitmap | **1** | **0** | **0** | **16.8ms** |

The single remaining full-screen filter is `hue-rotate` on the aurora, which is
a colour matrix on the GPU and changes twice per chapter. The index title also
carries a `drop-shadow`, which is a filter and does take a surface, but a
text-sized one: it is in the budget and it is not in the table.

Deliberately *not* here, each having been in an earlier version:

- an animated `filter` or `mask-image` on a full-bleed image
- an oversized plate moved by `transform` to avoid a gradient repaint (it avoids
  the repaint by holding a 3200 x 1900 texture for the session, which is worse)
- a rotating gradient angle on a visible element
- `mix-blend-mode` plus a 25px blur on an infinitely animating layer
- six `backdrop-filter` elements in permanently mounted chrome
- ~25 animated CSS custom properties on the stage root, which invalidate
  inherited style for the entire subtree every frame
- a `getComputedStyle` read on the root inside a permanent `requestAnimationFrame`
  loop

Measured over a full click-through of the loading exit, the cut and the four
second index reveal: 551 frames, median 16.7ms, **max 16.9ms, zero frames over
20ms**. Across a longer run that also walks three chapters: 1930 frames, six over
33ms, none over 100ms, zero long tasks.

### One clip at a time

Timelines are built per play, which means starting a new one does not stop the
previous one: they are different objects. The engine tracks the scrub in flight
and kills it before starting another. Without that, two clips write the same
properties on the same elements on the same frame and the last writer of each
frame wins, which looks exactly like stutter and is not.

It is also how the loading bar ended up sitting on top of the slogan meant to
replace it: its fade-out and its own fade-in were running at once.

### One track per target and property

A track owns one property on one target for the whole clip, and its segments
become a single GSAP tween with keyframes. Splitting a fade-in and a fade-out
into two tracks, or letting one segment become one tween each, puts several
tweens in charge of the same value and the winner is whichever GSAP renders
last. `buildTimeline` warns in development if a clip breaks this.

### Entering a window is not performing it

A window that opens at frame 130 has to travel over frames 0 to 129 to get
there, and every cue on the way fires unless the jump is silenced. The loading
clip chimes at frame 60, so its exit range rang the bell it had already rung on
the way in — twice per entrance, both landing on the click.

`playRange` now seeks to the start of the window with events suppressed before
it starts the scrub, and `seekFrame` does the same. Landing on a frame is not a
performance of everything before it. This one is invisible on screen and only
shows up in the audio, which is why it survived until the entrance had music to
be out of step with.

### Measuring on your own machine

Performance here is a property of the GPU, not of the code. Open any scene with
the `#perf` hash and a panel appears with live fps, worst frame, and a toggle per
candidate layer. Flip them one at a time: whichever one moves the numbers is the
answer on that machine.

```
http://localhost:3000/#perf
```

### Two coordinate spaces that agree at exactly one aspect ratio

The best bug in the project, because it was invisible in every test and obvious
on the machine it was reported from.

The artwork is laid out by `object-fit: cover`, which scales it by
`max(100vw / 1920, 100dvh / 1080)`. The stage unit is `min` of the same two
quantities. Those are equal when the window is exactly 16:9 and at no other
shape, so anything positioned in stage units slides away from the picture as the
window departs from 16:9 — linearly with distance from the left edge.

The key light was positioned in stage units. On a 16:9 window it was perfect. On
a wide window it sat 30 pixels off the first person, 90 off the third, and 150
off the sixth, which is exactly how it was reported: *fine at the start, wrong
from Wira on, worse to the right.*

Every headless check had run at 1600x900. Adding aspect ratios to the harness
found it in one pass, and the fix is structural rather than arithmetic:
`.kv-frame` is the cover rect written in CSS, and everything that has to agree
with the picture lives inside one. Measured miss is now 0 image pixels at
aspects from 0.75 to 3.56.

The lesson is not about `cover`. It is that a conversion between two coordinate
systems will happily absorb any amount of correction and still be wrong, because
the fault was never the arithmetic. The first fix here *was* a conversion, and it
made the numbers agree at 16:9.

### The canvases were never visible

Worth recording because it hid for the entire build. A `<canvas>` is a replaced
element, so `position: absolute; inset: 0` over-constrains it and it keeps its
intrinsic size rather than stretching. Both canvases sat at their default
300 x 150 in the top left corner, drawing correctly into a box nobody could see.
The cut had never shown a single speed line. They now carry an explicit
`width/height: 100%` and render at reduced resolution, which is the cheap way to
draw soft shapes: the snow at half, the streaks at three quarters.

---

## Accessibility

- `prefers-reduced-motion` is honored by the engine, not by CSS alone. Every
  `play()` becomes a synchronous seek to the end frame, so the page reaches every
  correct visual state without spending four seconds getting there.
- All CTAs pass WCAG AA against their backgrounds. The primary sits on the accent
  at ~13.5:1; the ghost carries its own scrim.
- Chapter position is announced via a visually hidden live region; the pips are
  `aria-hidden` decoration.
- The dialog traps nothing it should not: Escape closes, focus moves in on open
  and returns on close.
- Progress is a real `role="progressbar"` tracking real bytes.

## Asset credit

`public/kv/hero.*` is an original AI-generated illustration supplied for this
project. The event, the court, and Lanternfall Studio are fictional. Nothing here
is affiliated with HoYoverse or Genshin Impact; the reference was studied for its
architecture only.

# The Winter Court Awaits

A cinematic game-event microsite, built as a working port of the architecture
HoYoverse uses for its Genshin event pages. Next.js 16, React 19, Tailwind v4,
GSAP.

```bash
npm run dev     # http://localhost:3000
npm run build && npm start
```

---

## What this is

Not a landing page. A **fixed 1920 x 1080 stage** with a scene machine, four
authored timelines, and a key visual that is treated as a set rather than as a
background image. The user walks an audience with six members of a winter court,
then reserves a place before the gate opens.

Scene flow:

```
LOADING ──enter──▶ INDEX ──begin──▶ CHAPTER 1..6 ──▶ RESERVE
                     └──────────reserve───────────────┘
```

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
  target: ".kv-soft-a",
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
grade resolve     ██████████████
focus sweep A       ██████████
focus sweep B             ██████████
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

### 5. Everything that moves is a plate

`components/stage/layers/Backdrop.tsx`

The key visual is four copies of the same artwork, stacked, and the only thing
that ever animates is their opacity:

| plate | what it is | what it does |
|---|---|---|
| `kv-graded` | sharp, **static** grade filter | always on, the floor |
| `kv-plain` | sharp, no filter | fades in, so the grade resolves |
| `kv-soft-a` | pre-blurred, **static** mask, left | fades out first |
| `kv-soft-b` | pre-blurred, **static** mask, right | fades out second |

The obvious way to write this is one plate with `filter` and `mask-image`
animated, which is what the first version did. It re-rasterised two million
pixels on every frame of a four second shot and stuttered on anything without a
generous GPU. Both effects are now produced by crossfading finished rasters, and
retiring the two masked halves on a stagger sweeps focus across the frame using
nothing but opacity.

The soft plates are a 480 x 270 bitmap the GPU upscales. There is no
`filter: blur()` anywhere in this project.

The same rule applies to the key light: an oversized plate with a soft hole in
it, moved by `transform`, rather than a radial gradient whose position animates.

---

## Layout notes

**Caption side follows the key light.** The six of the court stand shoulder to
shoulder across the full width of the artwork, so a fixed caption column would
sit on top of whoever is being introduced for half the audience. The caption and
its scrim mirror to the opposite edge at the midpoint, during the frames where
the old caption has gone and the new one has not arrived. The swap is never seen.

**Scrims are tied to the copy they serve.** The artwork is brightest exactly
where the type sits. Each scrim is faded by the same track as the text above it,
so it arrives and leaves with the copy instead of sitting there as permanent
grime. There are two of them, one per edge, crossfaded rather than rotated.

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
| 21 mp3 files, triggered on `setTimeout` offsets | WebAudio synthesis, triggered on timeline cues | Zero bytes over the wire, and cues are frame-accurate rather than wall-clock. |
| 59 MB over 192 requests | ~500 KB | One key visual instead of 133 PNGs and 48 Spine skeletons. |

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
/#at=reserve      settled reserve panel
/#at=rules        reserve panel with the event details dialog open
/#debug           exposes window.__stage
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

The whole page is a rule: **every raster is produced once.** Filters, masks and
gradients are static; the engine only ever changes `opacity` and `transform`.

Things that are deliberately *not* here, each of which was in an earlier version
and each of which cost real frames:

- an animated `filter` on a full-bleed image (grade)
- an animated `mask-image` on a full-bleed image (focus)
- an animated radial-gradient position (key light)
- a rotating gradient angle (scrim)
- `mix-blend-mode` plus a 25px blur on an infinitely animating layer (aurora)
- six `backdrop-filter` elements in permanently mounted chrome
- ~25 animated CSS custom properties on the stage root, which invalidate
  inherited style for the entire subtree on every frame
- a `getComputedStyle` read on the root in a permanent `requestAnimationFrame`
  loop (the streak canvas now reads a property off itself, and only while a cut
  is actually running)

Measured over a full click-through of the loading exit, the cut and the four
second index reveal: median frame 16.7ms, p99 16.8ms, one frame over 20ms out of
554.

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

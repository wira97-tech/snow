import Stage from "@/components/stage/Stage";
import { CHAPTERS, EVENT, LEGAL, LOADING_COPY } from "@/lib/content";

/**
 * Server shell.
 *
 * The stage itself has to be a client island: it owns a scene machine, four
 * GSAP timelines and two canvases. What stays on the server is this shell and
 * the no-script fallback, so the page still says what it is without JavaScript.
 */
export default function Page() {
  return (
    <main>
      <Stage />

      <noscript>
        <div className="mx-auto max-w-720 px-40 py-64 text-body text-paper">
          <h1 className="display-ital text-head">
            {EVENT.wordmark.join(" ")} {EVENT.wordmarkTail}
          </h1>
          <p className="mt-16 text-paper-dim">{LOADING_COPY.tagline}</p>

          {/* The walk needs JavaScript, but the six of them do not. */}
          <ul className="mt-24 flex flex-col gap-12">
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <strong className="text-paper">{c.name}</strong>
                <span className="text-paper-dim">, {c.role}. {c.line}</span>
              </li>
            ))}
          </ul>

          <p className="mt-24 text-caption text-paper-faint">{LEGAL.copyright}</p>
        </div>
      </noscript>
    </main>
  );
}

"use client";

import {
  ArrowLeft,
  Globe,
  Question,
  ShareNetwork,
  SpeakerHigh,
  SpeakerSlash,
  UserCircle,
} from "@phosphor-icons/react/dist/ssr";
import { IconButton } from "./Button";
import { LEGAL, TOPBAR_LABELS } from "@/lib/content";
import { Z } from "@/lib/layers";

/**
 * Top bar and legal footer.
 *
 * Both live outside the scene stack and fade together on `hidden`, which is the
 * 300ms window the engine waits out before it starts moving the camera. If the
 * chrome were still on screen during a camera move it would read as detached,
 * because it is: HTML does not travel with the shot.
 *
 * One icon family (Phosphor), one weight (bold), everywhere.
 */

const ICON = 30;

export function TopBar({
  hidden,
  soundOn,
  canGoBack,
  onSound,
  onRules,
  onShare,
  onBack,
}: {
  hidden: boolean;
  soundOn: boolean;
  canGoBack: boolean;
  onSound: () => void;
  onRules: () => void;
  onShare: () => void;
  onBack: () => void;
}) {
  return (
    <header
      className={`absolute inset-x-0 top-0 flex items-start justify-between px-56 pt-34 ui-fade ${
        hidden ? "ui-hidden" : ""
      }`}
      style={{ zIndex: Z.chrome }}
    >
      <div className="flex items-center gap-14">
        {canGoBack ? (
          <IconButton label={TOPBAR_LABELS.back} onClick={onBack}>
            <ArrowLeft size={ICON} weight="bold" />
          </IconButton>
        ) : null}
        <IconButton label={TOPBAR_LABELS.account}>
          <UserCircle size={ICON} weight="bold" />
        </IconButton>
      </div>

      <nav className="flex items-center gap-14">
        <IconButton label={TOPBAR_LABELS.language}>
          <Globe size={ICON} weight="bold" />
        </IconButton>
        <IconButton label={TOPBAR_LABELS.rules} onClick={onRules}>
          <Question size={ICON} weight="bold" />
        </IconButton>
        <IconButton
          label={soundOn ? TOPBAR_LABELS.soundOn : TOPBAR_LABELS.soundOff}
          aria-pressed={soundOn}
          onClick={onSound}
        >
          {soundOn ? (
            <SpeakerHigh size={ICON} weight="bold" />
          ) : (
            <SpeakerSlash size={ICON} weight="bold" />
          )}
        </IconButton>
        <IconButton label={TOPBAR_LABELS.share} onClick={onShare}>
          <ShareNetwork size={ICON} weight="bold" />
        </IconButton>
      </nav>
    </header>
  );
}

export function LegalFooter({ hidden }: { hidden: boolean }) {
  return (
    <footer
      className={`absolute inset-x-0 bottom-0 flex items-center justify-between px-56 pb-26 text-caption text-paper-dim ui-fade ${
        hidden ? "ui-hidden" : ""
      }`}
      style={{ zIndex: Z.chrome }}
    >
      <div className="flex items-center gap-22">
        <a className="transition-colors hover:text-accent" href="/privacy">
          {LEGAL.privacy}
        </a>
        <span aria-hidden className="h-16 w-px bg-paper-faint/50" />
        <a className="transition-colors hover:text-accent" href="/terms">
          {LEGAL.terms}
        </a>
      </div>
      <p>{LEGAL.copyright}</p>
    </footer>
  );
}

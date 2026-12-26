import type { HudSnapshot } from '../game/types';
import {
  AmberIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  FruitIcon,
  HeartPip,
  PauseIcon,
  RestartIcon,
  ShieldIcon,
  SoundIcon,
} from './GameIcons';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isDuckHeld: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onTouchJump: () => void;
  onTouchDuckChange: (held: boolean) => void;
}

export function HudOverlay({
  hud,
  muted,
  isDuckHeld,
  onToggleMute,
  onTogglePause,
  onRestart,
  onTouchJump,
  onTouchDuckChange,
}: HudOverlayProps) {
  const showActivePowerups = hud.multiplierTimer > 0 || hud.shieldTimer > 0;
  const chaseWarning = hud.dinoCloseness > 0.62;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Vitality Pips + Chase Proximity Cue + Active Power-ups */}
        <div className="flex flex-col gap-1.5">
          <div
            className="flex items-center gap-1"
            aria-label={`Lives remaining: ${hud.lives} out of ${hud.maxLives}`}
          >
            {Array.from({ length: hud.maxLives }).map((_, idx) => (
              <HeartPip key={idx} filled={idx < hud.lives} />
            ))}
          </div>

          {chaseWarning && hud.phase === 'playing' && (
            <span className="font-display text-xs font-bold tracking-wide text-[#FFE17D] hud-text-stroke-sm sm:text-sm">
              T-Rex Close!
            </span>
          )}

          {showActivePowerups && (
            <div className="flex flex-col gap-1">
              {hud.multiplierTimer > 0 && (
                <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] bg-[#FFF8EB] px-2.5 py-1 shadow-[0_2px_0_#2B1B14]">
                  <FruitIcon className="h-4 w-4 shrink-0" />
                  <span className="font-display text-xs font-bold text-[#C83566] tabular-nums">
                    2× · {Math.ceil(hud.multiplierTimer)}s
                  </span>
                  <div className="h-2 w-12 overflow-hidden rounded-full border border-[#2B1B14] bg-[#F2E3CC]">
                    <div
                      className="h-full bg-[#FF5E8E]"
                      style={{
                        width: `${Math.min(100, (hud.multiplierTimer / hud.multiplierMax) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {hud.shieldTimer > 0 && (
                <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] bg-[#FFF8EB] px-2.5 py-1 shadow-[0_2px_0_#2B1B14]">
                  <ShieldIcon className="h-4 w-4 shrink-0" />
                  <span className="font-display text-xs font-bold text-[#147488] tabular-nums">
                    Shield · {Math.ceil(hud.shieldTimer)}s
                  </span>
                  <div className="h-2 w-12 overflow-hidden rounded-full border border-[#2B1B14] bg-[#E3F2F5]">
                    <div
                      className="h-full bg-[#56D6E8]"
                      style={{
                        width: `${Math.min(100, (hud.shieldTimer / hud.shieldMax) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Score + Best + Utility Icon Buttons */}
        <div className="flex items-start gap-2 sm:gap-3">
          <div className="flex flex-col items-end leading-none">
            <div className="flex items-baseline gap-2">
              {hud.scoreMultiplier > 1 && (
                <span className="font-display text-sm font-bold text-[#FF5E8E] hud-text-stroke-sm sm:text-base">
                  2×
                </span>
              )}
              <span
                className="font-display text-3xl font-bold text-[#FFF8EB] hud-text-stroke tabular-nums sm:text-4xl"
                aria-label={`Score: ${Math.round(hud.score)}`}
              >
                {Math.round(hud.score)}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs font-extrabold text-[#2B1B14] tabular-nums sm:text-sm">
              <span>Best {Math.round(Math.max(hud.bestScore, hud.score))}</span>
              <span aria-hidden="true" className="opacity-50">·</span>
              <span className="inline-flex items-center gap-1">
                <AmberIcon className="h-3.5 w-3.5" />
                {hud.amberCollected}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              aria-pressed={muted}
              title="Mute (M)"
              className="comic-button-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl sm:h-11 sm:w-11"
            >
              <SoundIcon muted={muted} />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
              title="Pause (P / Esc)"
              className="comic-button-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl sm:h-11 sm:w-11"
            >
              <PauseIcon paused={hud.phase === 'paused'} />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart run"
              title="Restart (R)"
              className="comic-button-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl sm:h-11 sm:w-11"
            >
              <RestartIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Center Countdown Beat (3 · 2 · 1) */}
      {hud.countdownNumber > 0 && hud.phase === 'playing' && (
        <div className="flex flex-col items-center justify-center">
          <div
            className="font-display text-7xl font-bold text-[#FFD166] hud-text-stroke sm:text-8xl"
            aria-live="assertive"
          >
            {hud.countdownNumber}
          </div>
          <span className="font-display mt-1 text-lg font-bold tracking-wide text-[#FFF8EB] hud-text-stroke-sm sm:text-xl">
            Get Ready!
          </span>
        </div>
      )}

      {/* Bottom Touch Controls (prominent on phones/tablets, discreet & unobtrusive on desktop) */}
      <div className="flex items-end justify-between gap-3 pb-1">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onTouchDuckChange(true);
          }}
          onPointerUp={() => onTouchDuckChange(false)}
          onPointerLeave={() => onTouchDuckChange(false)}
          onPointerCancel={() => onTouchDuckChange(false)}
          aria-label="Hold to duck"
          className={`pointer-events-auto font-display flex h-14 min-w-[104px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] px-4 text-base font-bold shadow-[0_4px_0_#2B1B14] active:translate-y-0.5 md:opacity-80 md:hover:opacity-100 ${
            isDuckHeld
              ? 'bg-[#2A9D8F] text-[#FFF8EB]'
              : 'bg-[#FFF8EB]/92 text-[#2B1B14]'
          }`}
        >
          <ArrowDownIcon className="h-5 w-5" />
          <span>Duck</span>
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onTouchJump();
          }}
          aria-label="Tap to jump"
          className="pointer-events-auto font-display flex h-14 min-w-[104px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] bg-[#E85D3F]/95 px-4 text-base font-bold text-[#FFF8EB] shadow-[0_4px_0_#2B1B14] active:translate-y-0.5 md:hidden"
        >
          <ArrowUpIcon className="h-5 w-5" />
          <span>Jump</span>
        </button>
      </div>
    </div>
  );
}

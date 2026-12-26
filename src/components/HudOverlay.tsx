import type { ReactNode } from 'react';
import type { HudSnapshot } from '../game/types';
import {
  AmberIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  ClockIcon,
  FossilIcon,
  FruitIcon,
  HeartPip,
  MagnetIcon,
  PauseIcon,
  RestartIcon,
  RocketIcon,
  ShieldIcon,
  SoundIcon,
} from './GameIcons';

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isDuckHeld: boolean;
  milestoneToast: string | null;
  tutorialStep: 'jump' | 'duck' | 'done' | null;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onTouchJump: () => void;
  onTouchDuckChange: (held: boolean) => void;
  onTouchRide?: () => void;
}

interface PowerupBadgeProps {
  label: string;
  remaining: number;
  max: number;
  ringColor: string;
  textColor: string;
  icon: ReactNode;
}

function PowerupBadge({ label, remaining, max, ringColor, textColor, icon }: PowerupBadgeProps) {
  const ratio = Math.min(1, Math.max(0, max > 0 ? remaining / max : 0));
  const r = 10;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - ratio);

  return (
    <div
      className="anim-hud-pop flex items-center gap-1.5 rounded-full border-2 border-[#2B1B14]/80 bg-[#FFF8EB]/90 py-0.5 pl-1 pr-2.5 shadow-[0_2px_0_rgba(43,27,20,0.4)]"
      aria-label={`${label}: ${Math.ceil(remaining)} seconds left`}
    >
      <div className="relative flex h-6 w-6 shrink-0 items-center justify-center">
        <svg viewBox="0 0 26 26" className="h-6 w-6 -rotate-90" aria-hidden="true">
          <circle cx="13" cy="13" r={r} fill="none" stroke="rgba(43,27,20,0.14)" strokeWidth="2.8" />
          <circle
            cx="13"
            cy="13"
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-150 ease-linear"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">{icon}</div>
      </div>
      <span className={`font-display text-xs font-bold tabular-nums ${textColor}`}>
        {Math.ceil(remaining)}s
      </span>
    </div>
  );
}

export function HudOverlay({
  hud,
  muted,
  isDuckHeld,
  milestoneToast,
  tutorialStep,
  onToggleMute,
  onTogglePause,
  onRestart,
  onTouchJump,
  onTouchDuckChange,
  onTouchRide,
}: HudOverlayProps) {
  const isVehicleActive = hud.vehicleTimer > 0;
  const isVehicleReady = !isVehicleActive && hud.vehicleCooldown <= 0;
  const showActivePowerups =
    hud.multiplierTimer > 0 ||
    hud.shieldTimer > 0 ||
    hud.magnetTimer > 0 ||
    hud.rocketTimer > 0 ||
    hud.slowMoTimer > 0;
  const chaseWarning = hud.dinoCloseness > 0.62;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Sleek uncluttered cluster */}
        <div className="flex max-w-[62vw] flex-col gap-1.5">
          {/* Row 1: Lives + crisp inline Daily tag */}
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-0.5"
              aria-label={`Lives remaining: ${hud.lives} out of ${hud.maxLives}`}
            >
              {Array.from({ length: hud.maxLives }).map((_, idx) => (
                <HeartPip key={idx} filled={idx < hud.lives} />
              ))}
            </div>

            {hud.isDaily && (
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#FFE066] hud-text-stroke-sm sm:text-xs">
                Daily
              </span>
            )}
          </div>

          {/* Row 2: Single airy capsule combining Rage/Boost meter & Fossil pips */}
          {(hud.phase === 'playing' || hud.phase === 'paused') && (
            <div className="anim-hud-pop flex w-fit flex-wrap items-center gap-2.5 rounded-full border-2 border-[#2B1B14]/80 bg-[#FFF8EB]/88 px-3 py-1 shadow-[0_2px_0_rgba(43,27,20,0.4)]">
              {/* Rage + Boost sliver */}
              <div
                className="flex items-center gap-1.5"
                aria-label={`T-Rex rage ${Math.round(hud.rageMeter)} percent`}
              >
                <span
                  className={`font-display text-[10px] font-bold uppercase tracking-wide transition-colors duration-200 sm:text-[11px] ${
                    chaseWarning ? 'text-[#C93024]' : 'text-[#4A3227]'
                  }`}
                >
                  {chaseWarning ? 'Near!' : 'Rage'}
                </span>
                <div className="flex flex-col gap-0.5">
                  <div className="h-2 w-16 overflow-hidden rounded-full bg-[#2B1B14]/15 sm:w-20">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ease-out ${
                        hud.rageMeter >= 70
                          ? 'bg-[#D93B2B]'
                          : hud.rageMeter >= 40
                            ? 'bg-[#F48C2E]'
                            : 'bg-[#2A9D8F]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, hud.rageMeter))}%` }}
                    />
                  </div>
                  <div
                    className="h-1 w-16 overflow-hidden rounded-full bg-[#2B1B14]/10 sm:w-20"
                    aria-label={`Near-miss boost ${Math.round(hud.boostCharge)} percent`}
                  >
                    <div
                      className="h-full rounded-full bg-[#38BDF8] transition-all duration-200 ease-out"
                      style={{ width: `${Math.min(100, Math.max(0, hud.boostCharge))}%` }}
                    />
                  </div>
                </div>
              </div>

              <span aria-hidden="true" className="h-4 w-px bg-[#2B1B14]/20" />

              {/* Fossils 0/3 OR active T-Rex RIDE countdown */}
              {hud.rideTimer > 0 ? (
                <div
                  className="anim-hud-pop flex items-center gap-1.5"
                  aria-label={`Riding T-Rex for ${Math.ceil(hud.rideTimer)} seconds`}
                >
                  <FossilIcon className="h-4 w-4 shrink-0" filled />
                  <span className="font-display text-xs font-bold text-[#C94436] tabular-nums">
                    RIDE {Math.ceil(hud.rideTimer)}s
                  </span>
                </div>
              ) : (
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`Fossils collected: ${hud.fossilCount} of 3`}
                >
                  {[0, 1, 2].map((i) => {
                    const filled = i < hud.fossilCount;
                    return (
                      <span
                        key={`${i}-${filled ? 'on' : 'off'}`}
                        className={filled ? 'anim-fossil-pop inline-flex' : 'inline-flex opacity-65'}
                      >
                        <FossilIcon className="h-4 w-4" filled={filled} />
                      </span>
                    );
                  })}
                  <span className="font-display ml-1 text-[11px] font-bold text-[#4A3227] tabular-nums">
                    {hud.fossilCount}/3
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Row 3: Subtle biome name */}
          {hud.phase === 'playing' && (
            <span
              className={`font-display text-[11px] font-bold tracking-wide hud-text-stroke-sm transition-colors duration-500 sm:text-xs ${
                hud.isChristmas ? 'text-[#FFE066]' : 'text-[#FFF8EB]/95'
              }`}
            >
              {hud.terrainName}
            </span>
          )}

          {/* Row 4: Compact horizontal ring badges for active power-ups */}
          {showActivePowerups && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {hud.multiplierTimer > 0 && (
                <PowerupBadge
                  label="2× Score"
                  remaining={hud.multiplierTimer}
                  max={hud.multiplierMax}
                  ringColor="#FF5E8E"
                  textColor="text-[#B82E5B]"
                  icon={<FruitIcon className="h-3.5 w-3.5" />}
                />
              )}

              {hud.shieldTimer > 0 && (
                <PowerupBadge
                  label="Shield"
                  remaining={hud.shieldTimer}
                  max={hud.shieldMax}
                  ringColor="#38BDF8"
                  textColor="text-[#147488]"
                  icon={<ShieldIcon className="h-3.5 w-3.5" />}
                />
              )}

              {hud.magnetTimer > 0 && (
                <PowerupBadge
                  label="Magnet"
                  remaining={hud.magnetTimer}
                  max={hud.magnetMax}
                  ringColor="#48BB78"
                  textColor="text-[#226B46]"
                  icon={<MagnetIcon className="h-3.5 w-3.5" />}
                />
              )}

              {hud.rocketTimer > 0 && (
                <PowerupBadge
                  label="Boost"
                  remaining={hud.rocketTimer}
                  max={hud.rocketMax}
                  ringColor="#FF7B29"
                  textColor="text-[#B84514]"
                  icon={<RocketIcon className="h-3.5 w-3.5" />}
                />
              )}

              {hud.slowMoTimer > 0 && (
                <PowerupBadge
                  label="Slow-Mo"
                  remaining={hud.slowMoTimer}
                  max={hud.slowMoMax}
                  ringColor="#669DF6"
                  textColor="text-[#2758AD]"
                  icon={<ClockIcon className="h-3.5 w-3.5" />}
                />
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Score + Best + Utility Icon Buttons */}
        <div className="flex items-start gap-2 sm:gap-3">
          <div className="flex flex-col items-end leading-none">
            <div className="flex items-baseline gap-2">
              {hud.scoreMultiplier > 1 && (
                <span className="anim-hud-pop font-display text-sm font-bold text-[#FF5E8E] hud-text-stroke-sm sm:text-base">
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

      {/* Center Countdown Beat (3 · 2 · 1) with smooth elastic pop */}
      {hud.countdownNumber > 0 && hud.phase === 'playing' && (
        <div className="flex flex-col items-center justify-center">
          <div
            key={hud.countdownNumber}
            className="anim-countdown font-display text-7xl font-bold text-[#FFD166] hud-text-stroke sm:text-8xl"
            aria-live="assertive"
          >
            {hud.countdownNumber}
          </div>
          <span className="font-display mt-1 text-lg font-bold tracking-wide text-[#FFF8EB] hud-text-stroke-sm sm:text-xl">
            Get Ready!
          </span>
        </div>
      )}

      {/* Celebratory terrain / First-to-10,000 toast */}
      {milestoneToast && hud.countdownNumber === 0 && hud.phase === 'playing' && (
        <div className="flex justify-center">
          <div
            key={milestoneToast}
            role="status"
            className="anim-toast font-display rounded-full border-2 border-[#2B1B14] bg-[#FFD166]/95 px-5 py-1.5 text-center text-sm font-bold text-[#2B1B14] shadow-[0_3px_0_rgba(43,27,20,0.45)] sm:text-base"
          >
            {milestoneToast}
          </div>
        </div>
      )}

      {/* Short interactive first-run tutorial prompt */}
      {tutorialStep && !milestoneToast && hud.countdownNumber === 0 && hud.phase === 'playing' && (
        <div className="flex justify-center">
          <div
            key={tutorialStep}
            role="status"
            aria-live="polite"
            className="anim-toast font-display rounded-full border-2 border-[#2B1B14]/85 bg-[#FFF8EB]/95 px-4 py-1.5 text-center text-sm font-bold text-[#2B1B14] shadow-[0_3px_0_rgba(43,27,20,0.4)] sm:text-base"
          >
            {tutorialStep === 'jump'
              ? 'Jump! Space / ↑ or Swipe Up'
              : tutorialStep === 'duck'
                ? 'Duck! Hold ↓ or Swipe Down'
                : 'Nice moves! Outrun the T-Rex!'}
          </div>
        </div>
      )}

      {/* Bottom Touch Controls (smooth tactile transitions) */}
      <div className="flex items-end justify-between gap-2 pb-1 sm:gap-3">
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
          className={`pointer-events-auto font-display flex h-14 min-w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] px-3 text-base font-bold shadow-[0_4px_0_#2B1B14] transition-all duration-150 ease-out active:translate-y-0.5 active:scale-95 sm:min-w-[104px] sm:px-4 md:opacity-80 md:hover:opacity-100 ${
            isDuckHeld
              ? 'scale-95 bg-[#2A9D8F] text-[#FFF8EB]'
              : 'bg-[#FFF8EB]/92 text-[#2B1B14]'
          }`}
        >
          <ArrowDownIcon className="h-5 w-5" />
          <span>Duck</span>
        </button>

        {onTouchRide && hud.phase === 'playing' && (
          <button
            type="button"
            disabled={!isVehicleReady}
            onPointerDown={(e) => {
              e.preventDefault();
              if (isVehicleReady) onTouchRide();
            }}
            aria-label={
              isVehicleActive
                ? `Riding for ${Math.ceil(hud.vehicleTimer)} seconds`
                : isVehicleReady
                  ? 'Activate rideable (or press Up and Down together)'
                  : `Rideable recharging, ${Math.ceil(hud.vehicleCooldown)} seconds`
            }
            title="Ride! Press ↑ + ↓ together"
            className={`pointer-events-auto font-display flex h-12 min-w-[88px] items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] px-3 text-sm font-bold shadow-[0_3px_0_#2B1B14] transition-all duration-150 ease-out tabular-nums sm:h-11 sm:px-4 ${
              isVehicleActive
                ? 'cursor-default bg-[#FFD166] text-[#2B1B14]'
                : isVehicleReady
                  ? 'cursor-pointer bg-[#805AD5] text-[#FFF8EB] active:translate-y-0.5 active:scale-95'
                  : 'cursor-not-allowed bg-[#FFF8EB]/72 text-[#6E5B4B]'
            }`}
          >
            {isVehicleActive ? (
              <span>Ride {Math.ceil(hud.vehicleTimer)}s</span>
            ) : isVehicleReady ? (
              <>
                <span>Ride</span>
                <span className="hidden text-[11px] opacity-90 sm:inline">↑+↓</span>
              </>
            ) : (
              <span>Ride {Math.ceil(hud.vehicleCooldown)}s</span>
            )}
          </button>
        )}

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onTouchJump();
          }}
          aria-label="Tap to jump"
          className="pointer-events-auto font-display flex h-14 min-w-[92px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] bg-[#E85D3F]/95 px-3 text-base font-bold text-[#FFF8EB] shadow-[0_4px_0_#2B1B14] transition-all duration-150 ease-out active:translate-y-0.5 active:scale-95 sm:min-w-[104px] sm:px-4 md:hidden"
        >
          <ArrowUpIcon className="h-5 w-5" />
          <span>Jump</span>
        </button>
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { getBiomeTrait } from '../game/hazards';
import { formatTimeAttackClock } from '../game/modes';
import type { TerrainId } from '../game/terrains';
import type { HudSnapshot, MilestoneBanner } from '../game/types';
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

export interface TouchRipple {
  id: number;
  x: number;
  y: number;
}

interface HudOverlayProps {
  hud: HudSnapshot;
  muted: boolean;
  isDuckHeld: boolean;
  milestoneBanner: MilestoneBanner | null;
  tutorialStep: 'jump' | 'duck' | 'done' | null;
  showMoveGuide?: boolean;
  onDismissMoveGuide?: () => void;
  touchRipple?: TouchRipple | null;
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
  const expiring = remaining > 0 && remaining <= 1.8;
  const r = 10;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - ratio);

  return (
    <div
      className={`anim-hud-pop flex items-center gap-1.5 rounded-full border-2 border-[#2B1B14]/80 bg-[#FFF8EB]/92 py-0.5 pl-1 pr-2.5 shadow-[0_2px_0_rgba(43,27,20,0.4)] transition-opacity ${
        expiring ? 'anim-danger-pulse border-[#D93B2B]' : ''
      }`}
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
  milestoneBanner,
  tutorialStep,
  showMoveGuide,
  onDismissMoveGuide,
  touchRipple,
  onToggleMute,
  onTogglePause,
  onRestart,
  onTouchJump,
  onTouchDuckChange,
  onTouchRide,
}: HudOverlayProps) {
  const isVehicleActive = hud.vehicleTimer > 0;
  const isVehicleReady = !isVehicleActive && hud.vehicleCooldown <= 0;
  const vehicleCooldownPct =
    !isVehicleActive && !isVehicleReady && hud.vehicleCooldownMax > 0
      ? Math.max(0, Math.min(100, (1 - hud.vehicleCooldown / hud.vehicleCooldownMax) * 100))
      : 0;
  const showActivePowerups =
    hud.multiplierTimer > 0 ||
    hud.shieldTimer > 0 ||
    hud.magnetTimer > 0 ||
    hud.rocketTimer > 0 ||
    hud.slowMoTimer > 0;
  const chaseWarning = hud.dinoCloseness > 0.62;
  const criticalDanger = hud.phase === 'playing' && hud.dinoCloseness > 0.72 && hud.rideTimer <= 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Subtle danger vignette pulse when T-Rex is right behind you */}
      {criticalDanger && (
        <div
          aria-hidden="true"
          className="anim-danger-pulse pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 68px 10px rgba(217, 59, 43, 0.42)',
          }}
        />
      )}

      {/* Lightweight touch tap ripple */}
      {touchRipple && (
        <span
          key={touchRipple.id}
          aria-hidden="true"
          className="anim-touch-ripple pointer-events-none fixed z-0 h-14 w-14 rounded-full border-[3px] border-[#FFF8EB] bg-[#FFD166]/35"
          style={{ left: touchRipple.x, top: touchRipple.y }}
        />
      )}

      {/* Top Perimeter Clusters */}
      <div className="relative z-10 flex items-start justify-between gap-2">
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
            {hud.mode === 'practice' && (
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#7CE8FF] hud-text-stroke-sm sm:text-xs">
                Practice
              </span>
            )}
            {hud.mode === 'timeattack' && (
              <span
                className={`font-display inline-flex items-center gap-1 rounded-full border-2 border-[#2B1B14] px-2.5 py-0.5 text-xs font-bold tabular-nums shadow-[0_2px_0_rgba(43,27,20,0.4)] sm:text-sm ${
                  hud.timeRemaining <= 10
                    ? 'anim-danger-pulse bg-[#D93B2B] text-[#FFF8EB]'
                    : 'bg-[#FFD166] text-[#2B1B14]'
                }`}
                aria-label={`Time remaining: ${Math.ceil(hud.timeRemaining)} seconds`}
              >
                <ClockIcon className="h-3.5 w-3.5" />
                {formatTimeAttackClock(hud.timeRemaining)}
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

          {/* Row 3: Crisp biome name + unique trait */}
          {hud.phase === 'playing' && (() => {
            const trait = getBiomeTrait(hud.terrainId as TerrainId);
            return (
              <span
                className={`font-display text-[11px] font-bold tracking-wide hud-text-stroke-sm transition-colors duration-500 sm:text-xs ${
                  hud.isChristmas ? 'text-[#FFE066]' : 'text-[#FFF8EB]/95'
                }`}
              >
                {trait.shortName} · {trait.tag}
              </span>
            );
          })()}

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
        </div>
      )}

      {/* Richer Milestone / Biome / Unlock Banner */}
      {milestoneBanner && hud.countdownNumber === 0 && hud.phase === 'playing' && (
        <div className="relative z-10 flex justify-center px-2">
          <div
            key={milestoneBanner.id}
            role="status"
            aria-live="polite"
            className="anim-banner-in flex max-w-sm items-center gap-2.5 rounded-2xl border-[3px] border-[#2B1B14] px-4 py-2 text-left shadow-[0_4px_0_rgba(43,27,20,0.45)] sm:max-w-md sm:px-5"
            style={{
              backgroundColor:
                milestoneBanner.kind === 'unlock' || milestoneBanner.kind === 'christmas'
                  ? '#FFD166'
                  : milestoneBanner.kind === 'record'
                    ? '#FFE599'
                    : '#FFF8EB',
            }}
          >
            {milestoneBanner.swatches && milestoneBanner.swatches.length > 0 ? (
              <div className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                {milestoneBanner.swatches.map((hex, i) => (
                  <span
                    key={i}
                    className="h-4 w-4 rounded-full border-2 border-[#2B1B14]"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            ) : (
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#2B1B14] font-display text-sm font-bold text-[#2B1B14]"
                style={{ backgroundColor: milestoneBanner.accent ?? '#FFD166' }}
              >
                {milestoneBanner.kind === 'biome'
                  ? '▸'
                  : milestoneBanner.kind === 'record'
                    ? '★'
                    : '✦'}
              </span>
            )}
            <div className="min-w-0 leading-tight">
              <div className="truncate font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                {milestoneBanner.title}
              </div>
              {milestoneBanner.subtitle && (
                <div className="truncate text-[11px] font-extrabold text-[#5A3D2E] sm:text-xs">
                  {milestoneBanner.subtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact in-game move guide for new players (auto-fades or tap to dismiss) */}
      {(tutorialStep || showMoveGuide) && !milestoneBanner && hud.countdownNumber === 0 && hud.phase === 'playing' && (
        <div className="relative z-10 flex justify-center px-2">
          <button
            type="button"
            onClick={onDismissMoveGuide}
            aria-label="Dismiss move guide"
            className="pointer-events-auto anim-toast flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border-2 border-[#2B1B14]/85 bg-[#FFF8EB]/95 px-3.5 py-1.5 text-center text-[11px] font-extrabold text-[#2B1B14] shadow-[0_3px_0_rgba(43,27,20,0.38)] sm:px-4 sm:text-xs"
          >
            <span className={tutorialStep === 'jump' ? 'text-[#C94436]' : ''}>
              <strong>↑</strong> Jump
            </span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span className={tutorialStep === 'duck' ? 'text-[#186A5E]' : ''}>
              <strong>↓</strong> Duck
            </span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span>
              <strong>Air ↓</strong> Slam
            </span>
            <span aria-hidden="true" className="opacity-35">·</span>
            <span>
              <strong>↑+↓</strong> Ride
            </span>
          </button>
        </div>
      )}

      {/* Bottom Touch Controls (smooth tactile transitions) */}
      <div className="relative z-10 flex items-end justify-between gap-2 pb-1 sm:gap-3">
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
            className={`pointer-events-auto relative font-display flex h-14 min-w-[92px] items-center justify-center gap-1.5 overflow-hidden rounded-2xl border-[3px] border-[#2B1B14] px-3 text-sm font-bold shadow-[0_4px_0_#2B1B14] transition-all duration-150 ease-out tabular-nums sm:h-12 sm:px-4 ${
              isVehicleActive
                ? 'cursor-default bg-[#FFD166] text-[#2B1B14]'
                : isVehicleReady
                  ? 'cursor-pointer bg-[#805AD5] text-[#FFF8EB] active:translate-y-0.5 active:scale-95'
                  : 'cursor-not-allowed bg-[#FFF8EB]/78 text-[#5A4738]'
            }`}
          >
            {!isVehicleActive && !isVehicleReady && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 bg-[#C4B5FD]/70 transition-[width] duration-200 ease-linear"
                style={{ width: `${vehicleCooldownPct}%` }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {isVehicleActive ? (
                <span>
                  Ride {Math.ceil(hud.vehicleTimer)}s
                  {hud.vehicleWipeoutsLeft > 1 ? ` · ×${hud.vehicleWipeoutsLeft}` : ''}
                </span>
              ) : isVehicleReady ? (
                <>
                  <span>Ride</span>
                  <span className="hidden text-[11px] opacity-90 sm:inline">↑+↓</span>
                </>
              ) : (
                <span>Ride {Math.ceil(hud.vehicleCooldown)}s</span>
              )}
            </span>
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

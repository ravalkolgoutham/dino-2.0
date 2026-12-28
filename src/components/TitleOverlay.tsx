import { useEffect, useRef, useState } from 'react';
import type { ChristmasFirstStatus } from '../game/firebase';
import {
  BOOSTER_DEFINITIONS,
  PRACTICE_BIOMES,
  getBoostersTotalCost,
  type BoosterId,
  type GameMode,
} from '../game/modes';
import { getBiomeTrait } from '../game/hazards';
import type { TerrainId } from '../game/terrains';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import {
  AmberIcon,
  PaletteIcon,
  ShuffleIcon,
  SlidersIcon,
  SoundIcon,
  TrophyIcon,
  UserIcon,
} from './GameIcons';

interface TitleOverlayProps {
  bestScore: number;
  dailyBest: number;
  bestTimeAttackScore: number;
  pointsBank: number;
  amberBank: number;
  claimableCount: number;
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
  ambientVolume: number;
  userName: string | null;
  christmasStatus: ChristmasFirstStatus;
  authLoading: boolean;
  authError: string | null;
  selectedMode: GameMode;
  practiceBiome: TerrainId;
  armedBoosters: BoosterId[];
  onSelectMode: (mode: GameMode) => void;
  onSelectPracticeBiome: (biome: TerrainId) => void;
  onToggleBooster: (id: BoosterId) => void;
  onStart: () => void;
  onStartDaily: () => void;
  onOpenCustomize: () => void;
  onOpenQuests: () => void;
  onRandomize: () => void;
  onShowMoveGuide: () => void;
  onToggleMute: () => void;
  onChangeSfxVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
  onChangeAmbientVolume: (value: number) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onDismissAuthError?: () => void;
  onRetryCloudSync?: () => void;
}

export function TitleOverlay({
  bestScore,
  dailyBest,
  bestTimeAttackScore,
  pointsBank,
  amberBank,
  claimableCount,
  muted,
  sfxVolume,
  musicVolume,
  ambientVolume,
  userName,
  christmasStatus,
  authLoading,
  authError,
  selectedMode,
  practiceBiome,
  armedBoosters,
  onSelectMode,
  onSelectPracticeBiome,
  onToggleBooster,
  onStart,
  onStartDaily,
  onOpenCustomize,
  onOpenQuests,
  onRandomize,
  onShowMoveGuide,
  onToggleMute,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onChangeAmbientVolume,
  onSignIn,
  onSignOut,
  onDismissAuthError,
  onRetryCloudSync,
}: TitleOverlayProps) {
  const [audioOpen, setAudioOpen] = useState(false);
  const audioWrapRef = useRef<HTMLDivElement | null>(null);
  const boostersCost = selectedMode === 'daily' ? 0 : getBoostersTotalCost(armedBoosters);

  useEffect(() => {
    if (!audioOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (audioWrapRef.current && !audioWrapRef.current.contains(e.target as Node)) {
        setAudioOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setAudioOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [audioOpen]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top utility row: stats left, sign-in + mute right */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-extrabold text-[#2B1B14] sm:text-base">
          <span className="tabular-nums">
            Best <strong className="font-display text-lg sm:text-xl">{Math.round(bestScore)}</strong>
          </span>
          {dailyBest > 0 && (
            <>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="tabular-nums">
                Daily <strong className="font-display text-lg sm:text-xl">{Math.round(dailyBest)}</strong>
              </span>
            </>
          )}
          <span aria-hidden="true" className="opacity-45">·</span>
          <span className="tabular-nums">
            <strong className="font-display text-lg sm:text-xl">{Math.round(pointsBank)}</strong> pts
          </span>
          <span aria-hidden="true" className="opacity-45">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <AmberIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            <strong className="font-display text-lg sm:text-xl">{Math.round(amberBank)}</strong>
          </span>
        </div>

        <div className="pointer-events-auto relative ml-auto flex flex-col items-end gap-1" ref={audioWrapRef}>
          <div className="flex items-center gap-2">
            {userName ? (
              <div className="flex items-center gap-2 rounded-xl border-[2.5px] border-[#2B1B14] bg-[#FFF8EB] px-3 py-1.5 shadow-[0_3px_0_#2B1B14]">
                <UserIcon className="h-4 w-4 shrink-0 text-[#2A9D8F]" />
                <span className="max-w-[120px] truncate text-xs font-extrabold text-[#2B1B14] sm:max-w-[160px] sm:text-sm">
                  {userName}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSignOut();
                  }}
                  aria-label="Sign out of Google account"
                  className="cursor-pointer border-l-2 border-[#2B1B14]/20 pl-2 text-xs font-extrabold text-[#B83B24] hover:underline whitespace-nowrap"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSignIn();
                }}
                aria-label="Sign in with Google account"
                className="comic-button-secondary font-display flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap sm:px-3.5 sm:text-sm"
              >
                <UserIcon className="h-4 w-4" />
                <span>{authLoading ? 'Signing in...' : 'Sign in'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setAudioOpen((prev) => !prev);
              }}
              aria-label="Open audio settings"
              aria-expanded={audioOpen}
              aria-haspopup="dialog"
              className={`comic-button-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#2B1B14] sm:h-11 sm:w-11 ${
                audioOpen ? 'bg-[#FFE4B5]' : ''
              }`}
            >
              <SlidersIcon className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onShowMoveGuide();
              }}
              aria-label="Show move guide during next run"
              title="Move Guide"
              className="comic-button-secondary font-display flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-base font-bold text-[#2B1B14] sm:h-11 sm:w-11"
            >
              ?
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              aria-pressed={muted}
              className="comic-button-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#2B1B14] sm:h-11 sm:w-11"
            >
              <SoundIcon muted={muted} />
            </button>
          </div>

          {audioOpen && (
            <div
              role="dialog"
              aria-label="Audio settings"
              className="comic-panel anim-popover absolute right-0 top-[calc(100%+8px)] z-40 w-[min(calc(100vw-2rem),272px)] rounded-2xl p-4"
            >
              <AudioSettingsPanel
                compact
                muted={muted}
                sfxVolume={sfxVolume}
                musicVolume={musicVolume}
                ambientVolume={ambientVolume}
                onToggleMute={onToggleMute}
                onChangeSfxVolume={onChangeSfxVolume}
                onChangeMusicVolume={onChangeMusicVolume}
                onChangeAmbientVolume={onChangeAmbientVolume}
              />
            </div>
          )}
          {authError && (
            <div
              role="alert"
              className="flex max-w-xs items-start gap-2 rounded-xl border-2 border-[#8F2418]/60 bg-[#FFF8EB]/95 px-3 py-1.5 text-left text-xs font-extrabold leading-snug text-[#8F2418] shadow-[0_2px_0_rgba(43,27,20,0.22)]"
            >
              <span className="flex-1">{authError}</span>
              <div className="flex shrink-0 items-center gap-1.5">
                {onRetryCloudSync && userName && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onRetryCloudSync();
                    }}
                    className="cursor-pointer underline hover:text-[#2B1B14]"
                  >
                    Retry
                  </button>
                )}
                {onDismissAuthError && (
                  <button
                    type="button"
                    aria-label="Dismiss sign-in message"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onDismissAuthError();
                    }}
                    className="cursor-pointer px-0.5 text-sm leading-none text-[#8F2418]/80 hover:text-[#2B1B14]"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Centered upper-sky lockup */}
      <div className="mb-auto flex flex-col items-center text-center sm:-mt-2">
        <h1 className="sr-only">Canyon Dash</h1>
        <svg
          viewBox="0 0 640 182"
          className="h-auto w-[min(88vw,460px)]"
          aria-hidden="true"
        >
          <path
            d="M258 38 L276 12 L298 34 L320 6 L342 34 L364 12 L382 38 Z"
            fill="#E85D3F"
            stroke="#2B1B14"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <text
            x="320"
            y="102"
            textAnchor="middle"
            fontFamily="Fredoka, system-ui, sans-serif"
            fontWeight="700"
            fontSize="82"
            letterSpacing="2"
            fill="#FFF8EB"
            stroke="#2B1B14"
            strokeWidth="15"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            CANYON
          </text>
          <text
            x="320"
            y="166"
            textAnchor="middle"
            fontFamily="Fredoka, system-ui, sans-serif"
            fontWeight="700"
            fontSize="74"
            letterSpacing="4"
            fill="#F4A236"
            stroke="#2B1B14"
            strokeWidth="14"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          >
            DASH
          </text>
        </svg>

        {selectedMode === 'timeattack' && bestTimeAttackScore > 0 && (
          <p className="mt-1 text-xs font-extrabold text-[#2B1B14] tabular-nums sm:text-sm">
            Sprint Best {Math.round(bestTimeAttackScore)}
          </p>
        )}

        {/* Compact Game Mode Selector */}
        <div
          className="pointer-events-auto mt-2.5 inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border-[2.5px] border-[#2B1B14] bg-[#FFF8EB]/92 p-1 shadow-[0_3px_0_rgba(43,27,20,0.3)]"
          role="tablist"
          aria-label="Select game mode"
        >
          {(
            [
              { id: 'classic', label: 'Classic' },
              { id: 'daily', label: 'Daily' },
              { id: 'timeattack', label: '60s Sprint' },
              { id: 'practice', label: 'Practice' },
            ] as { id: GameMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={selectedMode === m.id}
              onClick={() => onSelectMode(m.id)}
              className={`font-display cursor-pointer rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:text-sm ${
                selectedMode === m.id
                  ? m.id === 'daily'
                    ? 'bg-[#FFD166] text-[#2B1B14] shadow-[0_2px_0_rgba(43,27,20,0.35)]'
                    : m.id === 'timeattack'
                      ? 'bg-[#F97316] text-[#FFF8EB] shadow-[0_2px_0_rgba(43,27,20,0.35)]'
                      : m.id === 'practice'
                        ? 'bg-[#0EA5E9] text-[#FFF8EB] shadow-[0_2px_0_rgba(43,27,20,0.35)]'
                        : 'bg-[#2B1B14] text-[#FFF8EB]'
                  : 'text-[#4A3227] hover:bg-[#FFE4B5]/75'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Biome Picker Row for Practice Mode */}
        {selectedMode === 'practice' && (
          <div className="pointer-events-auto mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {PRACTICE_BIOMES.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={practiceBiome === b.id}
                onClick={() => onSelectPracticeBiome(b.id)}
                className={`font-display inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] px-2.5 py-1 text-xs font-bold transition-colors ${
                  practiceBiome === b.id
                    ? 'bg-[#FFF8EB] text-[#2B1B14] shadow-[0_2px_0_#2B1B14]'
                    : 'bg-[#FFF8EB]/70 text-[#5A3D2E] hover:bg-[#FFF8EB]'
                }`}
              >
                <span
                  className="h-3 w-3 rounded-full border border-[#2B1B14]"
                  style={{ backgroundColor: b.swatch }}
                  aria-hidden="true"
                />
                {b.label}
                {practiceBiome === b.id && (
                  <span className="ml-0.5 text-[10px] font-extrabold opacity-70">
                    · {getBiomeTrait(b.id).tag}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Pre-Run Consumable Boosters (available outside Daily for fair seeded runs) */}
        {selectedMode !== 'daily' && (
          <div className="pointer-events-auto mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {BOOSTER_DEFINITIONS.map((b) => {
              const armed = armedBoosters.includes(b.id);
              const costIfAdded = armed ? boostersCost : boostersCost + b.costPoints;
              const canAfford = armed || pointsBank >= costIfAdded;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={!canAfford}
                  aria-pressed={armed}
                  title={b.shortDesc}
                  onClick={() => onToggleBooster(b.id)}
                  className={`font-display inline-flex items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] px-2.5 py-1 text-[11px] font-bold tabular-nums transition-all sm:text-xs ${
                    armed
                      ? 'cursor-pointer bg-[#FFD166] text-[#2B1B14] shadow-[0_2px_0_#2B1B14]'
                      : canAfford
                        ? 'cursor-pointer bg-[#FFF8EB]/85 text-[#4A3227] hover:bg-[#FFEBC2]'
                        : 'cursor-not-allowed bg-[#E5DACB]/85 text-[#7A685B]'
                  }`}
                >
                  <span>{armed ? '✓' : '+'} {b.name}</span>
                  <span className="opacity-75">{b.costPoints}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              if (selectedMode === 'daily') {
                onStartDaily();
              } else {
                onStart();
              }
            }}
            className="comic-button-primary pointer-events-auto font-display cursor-pointer whitespace-nowrap rounded-2xl px-7 py-2.5 text-xl font-bold tracking-wide sm:px-8 sm:py-3 sm:text-2xl"
          >
            {selectedMode === 'daily'
              ? 'Daily'
              : boostersCost > 0
                ? `Play · ${boostersCost}`
                : selectedMode === 'timeattack'
                  ? 'Play 60s'
                  : 'Play'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCustomize();
            }}
            aria-label="Customize runner avatar, dinosaur skin, rideable, and trails"
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-base font-bold sm:px-5 sm:py-3 sm:text-lg"
          >
            <PaletteIcon className="h-5 w-5" />
            Customize
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRandomize();
            }}
            aria-label="Randomize equipped avatar, dino skin, rideable, and trail"
            title="Randomize look"
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#EDE4FF] px-3.5 py-2.5 text-base font-bold text-[#3B2667] hover:bg-[#DDD0FF] sm:px-4 sm:py-3 sm:text-lg"
          >
            <ShuffleIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Shuffle</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenQuests();
            }}
            aria-label={
              claimableCount > 0
                ? `Daily Quests and Achievements, ${claimableCount} rewards ready to claim`
                : 'Daily Quests and Achievements'
            }
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl px-4 py-2.5 text-base font-bold sm:px-5 sm:py-3 sm:text-lg"
          >
            <TrophyIcon className="h-5 w-5" />
            <span>Quests{claimableCount > 0 ? ` (${claimableCount})` : ''}</span>
          </button>
        </div>

        <p className="mt-2 text-xs font-extrabold text-[#2B1B14]/85">
          {christmasStatus.claimed
            ? christmasStatus.isMe
              ? '10K Christmas Skins Won'
              : `10K Prize: ${christmasStatus.winnerName}`
            : '10K First Prize: Christmas Skins'}
        </p>
      </div>

      {/* Crisp minimal control line */}
      <div className="flex justify-center pb-1">
        <p className="text-center text-xs font-extrabold tracking-wide text-[#FFF8EB] hud-text-stroke-sm sm:hidden">
          Tap Jump · ↓ Duck · Air ↓ Slam
        </p>
        <p className="hidden text-center text-sm font-extrabold tracking-wide text-[#FFF8EB] hud-text-stroke-sm sm:block">
          ↑ Jump · ↓ Duck · Air ↓ Slam · ↑+↓ Ride
        </p>
      </div>
    </div>
  );
}

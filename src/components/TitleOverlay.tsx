import { useEffect, useRef, useState } from 'react';
import type { ChristmasFirstStatus } from '../game/firebase';
import { AudioSettingsPanel } from './AudioSettingsPanel';
import { AmberIcon, PaletteIcon, SlidersIcon, SoundIcon, TrophyIcon, UserIcon } from './GameIcons';

interface TitleOverlayProps {
  bestScore: number;
  dailyBest: number;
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
  onStart: () => void;
  onStartDaily: () => void;
  onOpenCustomize: () => void;
  onOpenQuests: () => void;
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
  onStart,
  onStartDaily,
  onOpenCustomize,
  onOpenQuests,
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
                <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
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

        <p className="mt-1 max-w-md text-sm font-extrabold text-[#2B1B14] sm:text-base">
          Outrun the T-Rex, grab power-ups, and complete daily quests.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="comic-button-primary pointer-events-auto font-display cursor-pointer whitespace-nowrap rounded-2xl px-8 py-3 text-xl font-bold tracking-wide sm:text-2xl"
          >
            Start Game
          </button>

          <button
            type="button"
            data-daily="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartDaily();
            }}
            aria-label="Play today's shared Daily Canyon layout"
            className="comic-button-secondary pointer-events-auto font-display cursor-pointer whitespace-nowrap rounded-2xl border-[#2B1B14] bg-[#FFD166] px-5 py-3 text-base font-bold text-[#2B1B14] hover:bg-[#FFC43D] sm:text-lg"
          >
            Daily Canyon
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCustomize();
            }}
            aria-label="Customize runner avatar and dinosaur skin"
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl px-5 py-3 text-base font-bold sm:text-lg"
          >
            <PaletteIcon className="h-5 w-5" />
            Customize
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
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl px-5 py-3 text-base font-bold sm:text-lg"
          >
            <TrophyIcon className="h-5 w-5" />
            <span>Quests{claimableCount > 0 ? ` (${claimableCount})` : ''}</span>
          </button>
        </div>

        <p className="mt-2.5 text-xs font-extrabold text-[#2B1B14] sm:text-sm">
          {christmasStatus.claimed
            ? christmasStatus.isMe
              ? 'You unlocked the exclusive Christmas 10,000-pt skins!'
              : `10,000-pt Christmas skins claimed by ${christmasStatus.winnerName}`
            : 'Reach 10,000 pts first to win exclusive Christmas skins!'}
        </p>
      </div>

      {/* Single flat borderless control hint line */}
      <div className="flex justify-center pb-1">
        <p className="text-center text-xs font-extrabold tracking-wide text-[#FFF8EB] hud-text-stroke-sm sm:text-sm">
          Space / ↑ Jump · ↓ Duck · P / Esc Pause · M Mute
        </p>
      </div>
    </div>
  );
}

import { AmberIcon, PaletteIcon, SoundIcon } from './GameIcons';

interface TitleOverlayProps {
  bestScore: number;
  pointsBank: number;
  muted: boolean;
  onStart: () => void;
  onOpenCustomize: () => void;
  onToggleMute: () => void;
}

export function TitleOverlay({
  bestScore,
  pointsBank,
  muted,
  onStart,
  onOpenCustomize,
  onToggleMute,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top quiet utility row: Best/Points on left, Mute on right */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-extrabold text-[#2B1B14] sm:text-base">
          <span className="tabular-nums">
            Best <strong className="font-display text-lg sm:text-xl">{Math.round(bestScore)}</strong>
          </span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <AmberIcon className="h-5 w-5" />
            <strong className="font-display text-lg sm:text-xl">{Math.round(pointsBank)}</strong> pts
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          aria-pressed={muted}
          className="comic-button-secondary pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl text-[#2B1B14] cursor-pointer"
        >
          <SoundIcon muted={muted} />
        </button>
      </div>

      {/* Centered upper-sky lockup keeping runner + T-Rex clearly visible below */}
      <div className="mb-auto flex flex-col items-center text-center sm:-mt-2">
        <h1 className="sr-only">Canyon Dash</h1>
        <svg
          viewBox="0 0 640 182"
          className="h-auto w-[min(90vw,490px)]"
          aria-hidden="true"
        >
          {/* Centered stylized dino crest crowning the wordmark */}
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
          Outrun the T-Rex across the sunlit canyon. Grab fruits and shields to boost your score.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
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
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCustomize();
            }}
            aria-label="Customize runner outfit and dinosaur skin"
            className="comic-button-secondary pointer-events-auto font-display flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-2xl px-6 py-3 text-lg font-bold sm:text-xl"
          >
            <PaletteIcon className="h-5 w-5" />
            Customize
          </button>
        </div>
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

import type { HudSnapshot } from '../game/types';
import { AmberIcon, PaletteIcon } from './GameIcons';

interface GameOverModalProps {
  hud: HudSnapshot;
  pointsBank: number;
  onPlayAgain: () => void;
  onOpenCustomize: () => void;
  onQuitToTitle: () => void;
}

export function GameOverModal({
  hud,
  pointsBank,
  onPlayAgain,
  onOpenCustomize,
  onQuitToTitle,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="comic-panel flex w-full max-w-md flex-col items-center rounded-3xl p-6 text-center">
        {hud.isNewBest && (
          <div className="mb-1 text-sm font-extrabold uppercase tracking-wider text-[#C94436]">
            ★ New Best Score ★
          </div>
        )}
        <h2 id="gameover-title" className="font-display text-4xl font-bold text-[#2B1B14]">
          Game Over
        </h2>
        <p className="mt-1 text-sm font-bold text-[#6E4C3B]">
          The T-Rex caught up — give it another dash!
        </p>

        {/* Stat Tiles */}
        <div className="mt-4 grid w-full grid-cols-3 gap-2.5 tabular-nums">
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Score
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(hud.score)}
            </div>
          </div>
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Best
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(hud.bestScore)}
            </div>
          </div>
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Dodged
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {hud.obstaclesDodged}
            </div>
          </div>
        </div>

        {/* Points Earned Summary */}
        <div className="mt-3 flex items-center gap-2 text-sm font-extrabold text-[#2B1B14] tabular-nums">
          <AmberIcon className="h-5 w-5" />
          <span>+{Math.round(hud.lastRunPointsEarned)} pts earned</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Bank: {Math.round(pointsBank)} pts</span>
        </div>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="comic-button-primary font-display cursor-pointer rounded-2xl px-6 py-3.5 text-xl font-bold"
          >
            Play Again
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenCustomize}
              className="comic-button-secondary font-display flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold sm:text-base"
            >
              <PaletteIcon className="h-4 w-4" />
              Customize
            </button>
            <button
              type="button"
              onClick={onQuitToTitle}
              className="comic-button-secondary font-display cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-bold sm:text-base"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

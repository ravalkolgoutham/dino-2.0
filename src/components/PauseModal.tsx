interface PauseModalProps {
  score: number;
  bestScore: number;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export function PauseModal({
  score,
  bestScore,
  onResume,
  onRestart,
  onQuitToTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="comic-panel flex w-full max-w-sm flex-col items-center rounded-3xl p-6 text-center">
        <h2 id="pause-title" className="font-display text-4xl font-bold text-[#2B1B14]">
          Paused
        </h2>

        <div className="mt-4 flex w-full justify-center gap-6 border-y-2 border-[#2B1B14]/15 py-3 tabular-nums">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Score
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(score)}
            </div>
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Best
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(Math.max(bestScore, score))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="comic-button-primary font-display cursor-pointer rounded-2xl px-6 py-3 text-lg font-bold"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="comic-button-secondary font-display cursor-pointer rounded-2xl px-6 py-2.5 text-base font-bold"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="comic-button-secondary font-display cursor-pointer rounded-2xl px-6 py-2.5 text-base font-bold"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

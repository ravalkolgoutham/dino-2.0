import { AudioSettingsPanel } from './AudioSettingsPanel';

interface PauseModalProps {
  score: number;
  bestScore: number;
  muted: boolean;
  sfxVolume: number;
  musicVolume: number;
  ambientVolume: number;
  reducedShake: boolean;
  onToggleMute: () => void;
  onChangeSfxVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
  onChangeAmbientVolume: (value: number) => void;
  onToggleReducedShake: () => void;
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export function PauseModal({
  score,
  bestScore,
  muted,
  sfxVolume,
  musicVolume,
  ambientVolume,
  reducedShake,
  onToggleMute,
  onChangeSfxVolume,
  onChangeMusicVolume,
  onChangeAmbientVolume,
  onToggleReducedShake,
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
      <div className="comic-panel flex max-h-[90vh] w-full max-w-sm flex-col items-center overflow-y-auto rounded-3xl p-5 text-center sm:p-6">
        <h2 id="pause-title" className="font-display text-3xl font-bold text-[#2B1B14] sm:text-4xl">
          Paused
        </h2>

        <div className="mt-3 flex w-full justify-center gap-6 border-y-2 border-[#2B1B14]/15 py-2.5 tabular-nums sm:mt-4 sm:py-3">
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

        <div className="mt-3.5 w-full rounded-2xl border-2 border-[#2B1B14]/15 bg-[#FFF3DB]/70 p-3">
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

        <div className="mt-4 flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="comic-button-primary font-display cursor-pointer rounded-2xl px-6 py-2.5 text-lg font-bold sm:py-3"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onToggleReducedShake}
            aria-pressed={reducedShake}
            className="comic-button-secondary font-display cursor-pointer rounded-2xl px-6 py-2 text-base font-bold sm:py-2.5"
          >
            Screen Shake: {reducedShake ? 'Reduced' : 'Normal'}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="comic-button-secondary font-display cursor-pointer rounded-2xl px-6 py-2 text-base font-bold sm:py-2.5"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={onQuitToTitle}
            className="comic-button-secondary font-display cursor-pointer rounded-2xl px-6 py-2 text-base font-bold sm:py-2.5"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}

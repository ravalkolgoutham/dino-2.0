import { getDinoSkinById, getOutfitById } from '../game/catalog';
import { getNextMilestone, type MilestoneReward } from '../game/milestones';
import type { HudSnapshot } from '../game/types';
import { AmberIcon, PaletteIcon, TrophyIcon } from './GameIcons';

interface GameOverModalProps {
  hud: HudSnapshot;
  pointsBank: number;
  amberBank: number;
  claimableCount: number;
  unlockedMilestones: MilestoneReward[];
  onPlayAgain: () => void;
  onOpenCustomize: () => void;
  onOpenQuests: () => void;
  onOpenLeaderboard?: () => void;
  onQuitToTitle: () => void;
}

interface HighlightBadge {
  label: string;
  bg: string;
  text: string;
}

function getRunHighlights(hud: HudSnapshot): HighlightBadge[] {
  const badges: HighlightBadge[] = [];
  if (hud.isNewDailyBest) {
    badges.push({ label: 'Daily Record!', bg: '#FFD166', text: '#2B1B14' });
  } else if (hud.isNewBest) {
    badges.push({ label: 'New Best!', bg: '#FFD166', text: '#2B1B14' });
  }
  if (hud.ridesTriggered > 0) {
    badges.push({
      label: hud.ridesTriggered > 1 ? `Rex Rider ×${hud.ridesTriggered}` : 'Rex Rider',
      bg: '#FFE5DD',
      text: '#B83B24',
    });
  }
  if (hud.nearMissCount >= 2) {
    badges.push({
      label: `Near-Miss Pro (${hud.nearMissCount})`,
      bg: '#DBEAFE',
      text: '#1E40AF',
    });
  }
  if (hud.slamCrushes >= 2) {
    badges.push({
      label: `Slam Master (${hud.slamCrushes})`,
      bg: '#FFEDD5',
      text: '#9A3412',
    });
  }
  if (hud.shieldSmashes >= 3) {
    badges.push({
      label: `Smash Master (${hud.shieldSmashes})`,
      bg: '#EDE9FE',
      text: '#5B21B6',
    });
  }
  if (hud.isChristmas) {
    badges.push({ label: 'Wonderland!', bg: '#DCFCE7', text: '#166534' });
  }
  return badges.slice(0, 3);
}

function formatRunDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}

export function GameOverModal({
  hud,
  pointsBank,
  amberBank,
  claimableCount,
  unlockedMilestones,
  onPlayAgain,
  onOpenCustomize,
  onOpenQuests,
  onOpenLeaderboard,
  onQuitToTitle,
}: GameOverModalProps) {
  const highlights = getRunHighlights(hud);
  const nextMs = getNextMilestone(Math.max(hud.bestScore, hud.score));
  const nextProgressPct = nextMs
    ? Math.min(100, Math.round((Math.max(hud.bestScore, hud.score) / nextMs.score) * 100))
    : 100;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/50 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="comic-panel flex max-h-[92vh] w-full max-w-md flex-col items-center overflow-y-auto rounded-3xl p-5 text-center sm:p-6">
        {(hud.isNewDailyBest || hud.isNewTimeAttackBest || hud.isNewBest) && (
          <div className="mb-1 text-xs font-extrabold uppercase tracking-wider text-[#C94436] sm:text-sm">
            {hud.isNewDailyBest
              ? '★ New Daily Best! ★'
              : hud.isNewTimeAttackBest
                ? '★ New Sprint Best! ★'
                : '★ New Best Score ★'}
          </div>
        )}
        <h2 id="gameover-title" className="font-display text-3xl font-bold text-[#2B1B14] sm:text-4xl">
          {hud.mode === 'timeattack'
            ? hud.timeUp
              ? 'Time Up!'
              : 'Sprint Over'
            : hud.mode === 'practice'
              ? 'Practice Over'
              : hud.isDaily
                ? 'Daily Over'
                : 'Game Over'}
        </h2>

        {/* Highlight Badges */}
        {highlights.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            {highlights.map((b) => (
              <span
                key={b.label}
                className="rounded-lg border-2 border-[#2B1B14] px-2 py-0.5 font-display text-[11px] font-bold"
                style={{ backgroundColor: b.bg, color: b.text }}
              >
                {b.label}
              </span>
            ))}
          </div>
        )}

        {/* Primary 3-stat strip */}
        <div className="mt-3.5 grid w-full grid-cols-3 gap-2 tabular-nums">
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Score
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(hud.score)}
            </div>
          </div>
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              {hud.isDaily ? 'Daily Best' : hud.mode === 'timeattack' ? 'Sprint Best' : 'Best'}
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {Math.round(
                hud.isDaily
                  ? Math.max(hud.dailyBest, hud.score)
                  : hud.mode === 'timeattack'
                    ? Math.max(hud.bestTimeAttackScore, hud.score)
                    : hud.bestScore
              )}
            </div>
          </div>
          <div className="rounded-2xl border-2 border-[#2B1B14] bg-[#FFEFD2] p-2">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6E4C3B]">
              Dodged
            </div>
            <div className="font-display text-2xl font-bold text-[#2B1B14]">
              {hud.obstaclesDodged}
            </div>
          </div>
        </div>

        {/* Secondary compact run highlights row */}
        <div className="mt-2 grid w-full grid-cols-3 gap-1.5 rounded-2xl border-2 border-[#2B1B14]/20 bg-[#FFFBF2] px-2.5 py-1.5 text-[11px] font-extrabold text-[#4A3227] tabular-nums">
          <div className="flex flex-col leading-tight">
            <span className="text-[9px] uppercase text-[#8A6D5B]">Near-Miss</span>
            <span className="font-display text-sm text-[#2B1B14]">{hud.nearMissCount}</span>
          </div>
          <div className="flex flex-col border-x border-[#2B1B14]/15 leading-tight">
            <span className="text-[9px] uppercase text-[#8A6D5B]">Time</span>
            <span className="font-display text-sm text-[#2B1B14]">{formatRunDuration(hud.playTimeSec)}</span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[9px] uppercase text-[#8A6D5B]">Biome</span>
            <span className="truncate font-display text-xs text-[#2B1B14]" title={hud.highestScoreBiome}>
              {hud.highestScoreBiome.replace('Red Rock ', '').replace('Ice Age ', '').replace(' Wonderland', '')}
            </span>
          </div>
        </div>

        {/* Bank Summary */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold text-[#2B1B14] tabular-nums sm:text-sm">
          <span>+{Math.round(hud.lastRunPointsEarned)} pts</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="inline-flex items-center gap-1">
            <AmberIcon className="h-4 w-4" />+{hud.amberCollected}
          </span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="opacity-75">{Math.round(pointsBank)} pts · {Math.round(amberBank)} ★</span>
        </div>

        {/* Milestones Unlocked This Run */}
        {unlockedMilestones.length > 0 && (
          <div className="mt-2.5 flex w-full flex-col gap-1.5">
            {unlockedMilestones.map((ms) => {
              const skin =
                ms.rewardKind === 'outfit'
                  ? getOutfitById(ms.rewardId)
                  : getDinoSkinById(ms.rewardId);
              const c1 = 'tunic' in skin ? skin.tunic : skin.body;
              const c2 = 'accent' in skin ? skin.accent : skin.crest;
              return (
                <div
                  key={ms.id}
                  className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#2B1B14] bg-[#FFE89C] px-3 py-1.5 text-left"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1" aria-hidden="true">
                      <span className="h-4 w-4 rounded-full border-2 border-[#2B1B14]" style={{ backgroundColor: c1 }} />
                      <span className="h-4 w-4 rounded-full border-2 border-[#2B1B14]" style={{ backgroundColor: c2 }} />
                    </div>
                    <div className="font-display text-xs font-bold text-[#2B1B14]">
                      +{ms.rewardName}
                    </div>
                  </div>
                  <span className="font-display text-[11px] font-bold text-[#92400E] tabular-nums">
                    +{ms.bonusAmber} ★
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Visual Progress Bar to Next Exclusive Milestone */}
        {nextMs && (
          <div className="mt-2.5 w-full rounded-xl border-2 border-[#2B1B14]/20 bg-[#FFF4DC] px-3 py-2 text-left">
            <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-[#6E4C3B]">
              <span>
                Next: <strong className="text-[#2B1B14]">{nextMs.rewardName}</strong>
              </span>
              <span className="tabular-nums text-[#2B1B14]">
                {Math.round(Math.max(hud.bestScore, hud.score)).toLocaleString()}/{nextMs.score.toLocaleString()}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#2B1B14] bg-[#E8D7BC]">
              <div
                className="h-full rounded-full bg-[#F4A236] transition-all duration-300"
                style={{ width: `${nextProgressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex w-full flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="comic-button-primary font-display cursor-pointer rounded-2xl px-6 py-3 text-xl font-bold"
          >
            Play Again
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenQuests}
              className="comic-button-secondary font-display flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold sm:text-base"
            >
              <TrophyIcon className="h-4 w-4" />
              Quests{claimableCount > 0 ? ` (${claimableCount})` : ''}
            </button>
            <button
              type="button"
              onClick={onOpenCustomize}
              className="comic-button-secondary font-display flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold sm:text-base"
            >
              <PaletteIcon className="h-4 w-4" />
              Customize
            </button>
          </div>

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="comic-button-secondary font-display cursor-pointer rounded-2xl bg-[#EAF2F8] px-5 py-2 text-sm font-bold text-[#2B1B14] hover:bg-[#D7E8F4] sm:text-base"
            >
              {hud.isDaily ? 'Daily Leaderboard' : 'Leaderboard'}
            </button>
          )}

          <button
            type="button"
            onClick={onQuitToTitle}
            className="font-display cursor-pointer rounded-xl py-1 text-sm font-bold text-[#6E4C3B] hover:text-[#2B1B14] hover:underline"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { getDinoSkinById, getOutfitById } from '../game/catalog';
import { getDailyDateKey, rankLeaderboardEntries } from '../game/daily';
import {
  subscribeAllTimeLeaderboard,
  subscribeDailyLeaderboard,
  type AllTimeLeaderboardEntry,
  type ChristmasFirstStatus,
  type DailyLeaderboardEntry,
} from '../game/firebase';
import { MILESTONE_REWARDS } from '../game/milestones';
import {
  ACHIEVEMENTS,
  getAchievementProgress,
  getDailyQuestsForDate,
} from '../game/quests';
import type { PlayerProgress } from '../game/storage';
import { getStreakStatus, STREAK_REWARDS } from '../game/streak';
import { AmberIcon, FlameIcon, UserIcon } from './GameIcons';

export type QuestsModalTab = 'daily' | 'achievements' | 'milestones' | 'leaderboard';

interface QuestsModalProps {
  progress: PlayerProgress;
  christmasStatus?: ChristmasFirstStatus;
  initialTab?: QuestsModalTab;
  currentUid?: string | null;
  authLoading?: boolean;
  onSignIn?: () => void;
  onPlayDaily?: () => void;
  onClaimDaily: (questId: string) => void;
  onClaimAchievement: (achievementId: string) => void;
  onClaimStreak?: () => void;
  onClose: () => void;
}

export function QuestsModal({
  progress,
  christmasStatus,
  initialTab = 'daily',
  currentUid = null,
  authLoading = false,
  onSignIn,
  onPlayDaily,
  onClaimDaily,
  onClaimAchievement,
  onClaimStreak,
  onClose,
}: QuestsModalProps) {
  const [tab, setTab] = useState<QuestsModalTab>(initialTab);
  const [lbScope, setLbScope] = useState<'daily' | 'alltime'>('daily');
  const [lbEntries, setLbEntries] = useState<(DailyLeaderboardEntry | AllTimeLeaderboardEntry)[]>([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbError, setLbError] = useState<string | null>(null);
  const todayKey = getDailyDateKey();
  const todayQuests = getDailyQuestsForDate(progress.dailyDate);
  const streakStatus = getStreakStatus(progress.loginStreak, todayKey);
  const unlockedCosmetics = progress.unlockedOutfits.length + progress.unlockedDinos.length;

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'leaderboard' || !currentUid) {
      setLbLoading(false);
      setLbError(null);
      return;
    }
    setLbLoading(true);
    setLbError(null);
    setLbEntries([]);
    const onSuccess = (entries: (DailyLeaderboardEntry | AllTimeLeaderboardEntry)[]) => {
      setLbEntries(entries);
      setLbLoading(false);
      setLbError(null);
    };
    const onFailure = (err: unknown) => {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('quota')) {
        setLbError('Leaderboard quota reached for today. Please check back tomorrow.');
      } else if (msg.toLowerCase().includes('permission')) {
        setLbError(
          lbScope === 'daily'
            ? 'Sign in with a verified Google account to view today’s rankings.'
            : 'Sign in with a verified Google account to view all-time rankings.'
        );
      } else {
        setLbError('Could not load live leaderboard right now. Please try again shortly.');
      }
      setLbLoading(false);
    };
    return lbScope === 'daily'
      ? subscribeDailyLeaderboard(todayKey, onSuccess, onFailure)
      : subscribeAllTimeLeaderboard(onSuccess, onFailure);
  }, [tab, lbScope, currentUid, todayKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dailyReady =
    todayQuests.filter(
      (q) => !progress.claimedDailyQuests.includes(q.id) && progress.dailyStats[q.statKey] >= q.target
    ).length + (streakStatus.claimedToday ? 0 : 1);

  const achReady = ACHIEVEMENTS.filter((a) => {
    const val = getAchievementProgress(a, progress.lifetimeStats, unlockedCosmetics);
    return !progress.claimedAchievements.includes(a.id) && val >= a.target;
  }).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quests-title"
    >
      <div className="comic-panel flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="quests-title" className="font-display text-2xl font-bold text-[#2B1B14] sm:text-3xl">
              Quests
            </h2>
          </div>
          <div className="flex items-center gap-2 rounded-xl border-2 border-[#2B1B14] bg-[#FFEBC2] px-3 py-1.5 font-display text-sm font-bold text-[#2B1B14] tabular-nums sm:text-base">
            <span>{Math.round(progress.pointsBank)} pts</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1">
              <AmberIcon className="h-4 w-4" />
              {Math.round(progress.amberBank)}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 sm:gap-2" role="tablist" aria-label="Rewards and leaderboard category">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'daily'}
            onClick={() => setTab('daily')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2 sm:text-sm ${
              tab === 'daily'
                ? 'bg-[#2A9D8F] text-[#FFF8EB]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Daily Quests {dailyReady > 0 ? `(${dailyReady})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'achievements'}
            onClick={() => setTab('achievements')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2 sm:text-sm ${
              tab === 'achievements'
                ? 'bg-[#E85D3F] text-[#FFF8EB]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Achievements {achReady > 0 ? `(${achReady})` : ''}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'milestones'}
            onClick={() => setTab('milestones')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2 sm:text-sm ${
              tab === 'milestones'
                ? 'bg-[#F4A236] text-[#2B1B14]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Milestones
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'leaderboard'}
            onClick={() => setTab('leaderboard')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2 sm:text-sm ${
              tab === 'leaderboard'
                ? 'bg-[#4A7C9B] text-[#FFF8EB]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Leaderboard
          </button>
        </div>

        {/* List */}
        <div className="mt-3 flex flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
          {tab === 'leaderboard' ? (
            <div className="flex flex-col gap-2.5">
              {/* Crisp mobile-first segmented toggle: Daily vs All-Time */}
              <div
                className="grid grid-cols-2 gap-1.5 rounded-2xl border-2 border-[#2B1B14] bg-[#F2E3CC] p-1"
                role="tablist"
                aria-label="Leaderboard timeframe"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={lbScope === 'daily'}
                  onClick={() => setLbScope('daily')}
                  className={`font-display cursor-pointer rounded-xl py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    lbScope === 'daily'
                      ? 'border-2 border-[#2B1B14] bg-[#4A7C9B] text-[#FFF8EB]'
                      : 'border-2 border-transparent text-[#5A3D2E] hover:bg-[#FFE9C6]'
                  }`}
                >
                  Daily Canyon
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lbScope === 'alltime'}
                  onClick={() => setLbScope('alltime')}
                  className={`font-display cursor-pointer rounded-xl py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                    lbScope === 'alltime'
                      ? 'border-2 border-[#2B1B14] bg-[#E85D3F] text-[#FFF8EB]'
                      : 'border-2 border-transparent text-[#5A3D2E] hover:bg-[#FFE9C6]'
                  }`}
                >
                  All-Time Global
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#2B1B14]/20 bg-[#EAF2F8] px-3.5 py-2.5">
                <div>
                  <div className="font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                    {lbScope === 'daily' ? 'Daily Top 25' : 'All-Time Top 25'}
                  </div>
                  {lbScope === 'daily' && (
                    <div className="text-xs font-bold text-[#3D5B70]">{todayKey}</div>
                  )}
                </div>
                {lbScope === 'daily' && onPlayDaily && (
                  <button
                    type="button"
                    onClick={onPlayDaily}
                    className="comic-button-primary font-display cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap sm:text-sm"
                  >
                    Play Daily
                  </button>
                )}
              </div>

              {!currentUid ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] bg-[#FFFBF2] px-4 py-6 text-center">
                  <p className="max-w-sm text-sm font-extrabold text-[#2B1B14]">
                    {lbScope === 'daily' ? 'Sign in for Daily rankings.' : 'Sign in for Global rankings.'}
                  </p>
                  {onSignIn && (
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={onSignIn}
                      className="comic-button-secondary font-display flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold"
                    >
                      <UserIcon className="h-4 w-4" />
                      <span>{authLoading ? 'Signing in...' : 'Sign in'}</span>
                    </button>
                  )}
                </div>
              ) : lbLoading ? (
                <div className="rounded-2xl border-[2.5px] border-[#2B1B14]/20 bg-[#FFFBF2] p-5 text-center text-sm font-bold text-[#6E4C3B]">
                  Loading live rankings...
                </div>
              ) : lbError ? (
                <div
                  role="alert"
                  className="rounded-2xl border-[2.5px] border-[#8F2418]/50 bg-[#FFF5F2] p-4 text-center text-xs font-extrabold text-[#8F2418] sm:text-sm"
                >
                  {lbError}
                </div>
              ) : lbEntries.length === 0 ? (
                <div className="rounded-2xl border-[2.5px] border-[#2B1B14]/25 bg-[#FFFBF2] p-5 text-center">
                  <p className="font-display text-base font-bold text-[#2B1B14]">
                    {lbScope === 'daily'
                      ? 'No scores posted yet today!'
                      : 'No all-time scores posted yet!'}
                  </p>
                  <p className="mt-1 text-xs font-bold text-[#6E4C3B]">
                    {lbScope === 'daily'
                      ? 'Finish a Daily Canyon run to claim #1 on the board.'
                      : 'Finish any run while signed in to claim #1 worldwide.'}
                  </p>
                </div>
              ) : (
                rankLeaderboardEntries(lbEntries, currentUid).map((row) => {
                  const outfit = getOutfitById(row.selectedOutfit);
                  const dino = getDinoSkinById(row.selectedDino);
                  const podiumBg = row.isMe
                    ? 'bg-[#E6F8F3]'
                    : row.rank === 1
                    ? 'bg-[#FFF4CC]'
                    : row.rank === 2
                    ? 'bg-[#F2F4F7]'
                    : row.rank === 3
                    ? 'bg-[#FBE6D4]'
                    : 'bg-[#FFFBF2]';
                  const rankColor =
                    row.rank === 1
                      ? 'text-[#B56E0E]'
                      : row.rank === 2
                      ? 'text-[#4E5D6C]'
                      : row.rank === 3
                      ? 'text-[#9C4A1A]'
                      : 'text-[#6E4C3B]';
                  return (
                    <div
                      key={row.ownerId}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] px-3.5 py-2.5 ${podiumBg}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`font-display w-8 shrink-0 text-base font-bold tabular-nums ${rankColor}`}>
                          #{row.rank}
                        </span>
                        <div className="flex shrink-0 items-center -space-x-1" aria-hidden="true">
                          <span
                            className="h-4 w-4 rounded-full border-2 border-[#2B1B14]"
                            style={{ backgroundColor: outfit.tunic }}
                          />
                          <span
                            className="h-3.5 w-3.5 rounded-full border-2 border-[#2B1B14]"
                            style={{ backgroundColor: dino.body }}
                          />
                        </div>
                        <span className="truncate font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                          {row.displayName}
                        </span>
                        {row.isMe && (
                          <span className="shrink-0 rounded-lg border-2 border-[#2B1B14] bg-[#2A9D8F] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FFF8EB]">
                            You
                          </span>
                        )}
                      </div>
                      <span className="font-display shrink-0 text-base font-bold tabular-nums text-[#2B1B14] sm:text-lg">
                        {Math.round(row.score).toLocaleString()}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === 'milestones' ? (
            <>
              {MILESTONE_REWARDS.map((ms) => {
                const best = Math.max(progress.bestScore, progress.lifetimeStats.bestRunScore);
                const current = Math.min(ms.score, Math.round(best));
                const pct = Math.min(100, (current / ms.score) * 100);
                const unlocked =
                  ms.rewardKind === 'outfit'
                    ? progress.unlockedOutfits.includes(ms.rewardId)
                    : progress.unlockedDinos.includes(ms.rewardId);
                const skin =
                  ms.rewardKind === 'outfit'
                    ? getOutfitById(ms.rewardId)
                    : getDinoSkinById(ms.rewardId);
                const c1 = 'tunic' in skin ? skin.tunic : skin.body;
                const c2 = 'accent' in skin ? skin.accent : skin.crest;

                return (
                  <div
                    key={ms.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] p-3.5 ${
                      unlocked ? 'bg-[#FFF2CC]' : 'bg-[#FFFBF2]'
                    }`}
                  >
                    <div className="min-w-[180px] flex-1">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded-full border-2 border-[#2B1B14]" style={{ backgroundColor: c1 }} aria-hidden="true" />
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-[#2B1B14]" style={{ backgroundColor: c2 }} aria-hidden="true" />
                        <span className="font-display text-base font-bold text-[#2B1B14]">
                          {ms.rewardName}
                        </span>
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#B56E0E]">
                          Exclusive
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-[#5A3D2E]">
                        {ms.description} ({ms.rewardKind === 'outfit' ? 'Avatar' : 'Dino Skin'})
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
                          <div
                            className={`h-full ${unlocked ? 'bg-[#2A9D8F]' : 'bg-[#F4A236]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-[#2B1B14]">
                          {current.toLocaleString()}/{ms.score.toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7D4B12] tabular-nums">
                        <span>+{ms.bonusPoints} pts</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <AmberIcon className="h-3.5 w-3.5" />+{ms.bonusAmber}
                        </span>
                      </div>
                    </div>

                    {unlocked ? (
                      <span className="font-display text-sm font-bold text-[#186A5E]">
                        ✓ Unlocked
                      </span>
                    ) : (
                      <span className="text-xs font-extrabold text-[#6E4C3B] whitespace-nowrap">
                        Locked
                      </span>
                    )}
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] bg-[#FFEFE6] p-3.5">
                <div className="min-w-[180px] flex-1">
                  <div className="font-display text-base font-bold text-[#2B1B14]">
                    North Pole Legend & Jingle Frost Rex
                  </div>
                  <div className="text-xs font-bold text-[#5A3D2E]">
                    {christmasStatus?.claimed && !christmasStatus.isMe
                      ? `Claimed by ${christmasStatus.winnerName} at 10,000 pts`
                      : 'Reach 10,000 pts first worldwide (Christmas Wonderland)'}
                  </div>
                </div>
                <span className="font-display text-xs font-bold text-[#B83B24] whitespace-nowrap">
                  {christmasStatus?.isMe ? '✓ Won!' : christmasStatus?.claimed ? 'Claimed' : '1st to 10,000'}
                </span>
              </div>
            </>
          ) : tab === 'daily'
            ? (
              <>
                {/* 7-Day Escalating Daily Login Streak Card */}
                <div className="rounded-2xl border-[2.5px] border-[#2B1B14] bg-[#FFF0CC] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2B1B14] bg-[#FFD166]">
                        <FlameIcon className="h-5 w-5" />
                      </span>
                      <div className="leading-tight">
                        <div className="font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                          Daily Streak: {streakStatus.effectiveCount} day{streakStatus.effectiveCount === 1 ? '' : 's'}
                        </div>
                        <div className="text-[11px] font-bold text-[#6E4C3B]">
                          {streakStatus.claimedToday
                            ? 'Reward claimed! Come back tomorrow to keep it going.'
                            : streakStatus.continuing
                              ? `Day ${streakStatus.rewardDay} bonus ready (+${streakStatus.reward.points} pts, +${streakStatus.reward.amber} stars)`
                              : `Start your streak for +${streakStatus.reward.points} pts & +${streakStatus.reward.amber} stars!`}
                        </div>
                      </div>
                    </div>

                    {streakStatus.claimedToday ? (
                      <span className="font-display text-xs font-bold text-[#186A5E] whitespace-nowrap">
                        ✓ Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onClaimStreak?.()}
                        className="comic-button-primary font-display cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap sm:text-sm"
                      >
                        Claim Day {streakStatus.rewardDay}
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-7 gap-1">
                    {STREAK_REWARDS.map((r) => {
                      const claimed =
                        streakStatus.claimedToday
                          ? r.day <= streakStatus.rewardDay
                          : r.day < streakStatus.rewardDay;
                      const isToday = r.day === streakStatus.rewardDay && !streakStatus.claimedToday;
                      return (
                        <div
                          key={r.day}
                          className={`flex flex-col items-center rounded-xl border-2 px-1 py-1.5 text-center leading-tight tabular-nums ${
                            claimed
                              ? 'border-[#186A5E] bg-[#DDF5F0] text-[#186A5E]'
                              : isToday
                                ? 'border-[#2B1B14] bg-[#FFD166] text-[#2B1B14] shadow-[0_2px_0_#2B1B14]'
                                : r.isMega
                                  ? 'border-[#B45309] bg-[#FEF3C7] text-[#92400E]'
                                  : 'border-[#2B1B14]/25 bg-[#FFFBF2] text-[#6E4C3B]'
                          }`}
                        >
                          <span className="text-[9px] font-extrabold uppercase">D{r.day}</span>
                          <span className="mt-0.5 inline-flex items-center gap-0.5 font-display text-[11px] font-bold">
                            {claimed ? '✓' : r.amber}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {todayQuests.map((q) => {
                const current = Math.min(q.target, progress.dailyStats[q.statKey]);
                const pct = Math.min(100, (current / q.target) * 100);
                const claimed = progress.claimedDailyQuests.includes(q.id);
                const ready = !claimed && current >= q.target;

                return (
                  <div
                    key={q.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] p-3.5 ${
                      claimed ? 'bg-[#EAE2D4] opacity-85' : ready ? 'bg-[#E6F8F3]' : 'bg-[#FFFBF2]'
                    }`}
                  >
                    <div className="min-w-[180px] flex-1">
                      <div className="font-display text-base font-bold text-[#2B1B14]">
                        {q.title}
                      </div>
                      <div className="text-xs font-bold text-[#5A3D2E]">{q.description}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
                          <div
                            className={`h-full ${claimed || ready ? 'bg-[#2A9D8F]' : 'bg-[#F4A236]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-[#2B1B14]">
                          {current}/{q.target}
                        </span>
                      </div>
                      <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7D4B12] tabular-nums">
                        <span>+{q.rewardPoints} pts</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <AmberIcon className="h-3.5 w-3.5" />+{q.rewardAmber}
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="font-display text-sm font-bold text-[#186A5E]">
                        ✓ Claimed
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => onClaimDaily(q.id)}
                        className="comic-button-primary font-display cursor-pointer rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-xs font-extrabold text-[#6E4C3B] whitespace-nowrap">
                        In progress
                      </span>
                    )}
                  </div>
                );
              })}
              </>
            )
            : ACHIEVEMENTS.map((a) => {
                const rawVal = getAchievementProgress(a, progress.lifetimeStats, unlockedCosmetics);
                const current = Math.min(a.target, rawVal);
                const pct = Math.min(100, (current / a.target) * 100);
                const claimed = progress.claimedAchievements.includes(a.id);
                const ready = !claimed && current >= a.target;

                return (
                  <div
                    key={a.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[2.5px] border-[#2B1B14] p-3.5 ${
                      claimed ? 'bg-[#EAE2D4] opacity-85' : ready ? 'bg-[#FFF0DB]' : 'bg-[#FFFBF2]'
                    }`}
                  >
                    <div className="min-w-[180px] flex-1">
                      <div className="font-display text-base font-bold text-[#2B1B14]">
                        {a.title}
                      </div>
                      <div className="text-xs font-bold text-[#5A3D2E]">{a.description}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-[#2B1B14] bg-[#F2E3CC]">
                          <div
                            className={`h-full ${claimed || ready ? 'bg-[#E85D3F]' : 'bg-[#F4A236]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold tabular-nums text-[#2B1B14]">
                          {current}/{a.target}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-extrabold text-[#7D4B12] tabular-nums">
                        <span>+{a.rewardPoints} pts</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5">
                          <AmberIcon className="h-3.5 w-3.5" />+{a.rewardAmber}
                        </span>
                        {a.rewardOutfitId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#1D6F63]">
                              Unlocks {getOutfitById(a.rewardOutfitId).name}
                            </span>
                          </>
                        )}
                        {a.rewardDinoId && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B83B24]">
                              Unlocks {getDinoSkinById(a.rewardDinoId).name}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {claimed ? (
                      <span className="font-display text-sm font-bold text-[#B83B24]">
                        ✓ Claimed
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => onClaimAchievement(a.id)}
                        className="comic-button-primary font-display cursor-pointer rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap"
                      >
                        Claim
                      </button>
                    ) : (
                      <span className="text-xs font-extrabold text-[#6E4C3B] whitespace-nowrap">
                        Locked
                      </span>
                    )}
                  </div>
                );
              })}
        </div>

        <div className="mt-4 flex justify-end border-t-2 border-[#2B1B14]/15 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-button-secondary font-display cursor-pointer rounded-xl px-6 py-2.5 text-base font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  DINO_SKINS,
  RIDEABLE_ITEMS,
  RIDEABLE_SKINS,
  RUNNER_OUTFITS,
  getDinoSkinById,
  getOutfitById,
  getRideableById,
  getRideableSkinById,
} from '../game/catalog';
import { drawDino, drawRideable, drawRunner } from '../game/renderer';
import type { ChristmasFirstStatus } from '../game/firebase';
import type { PlayerProgress, UnlockKind } from '../game/storage';
import { AmberIcon } from './GameIcons';

interface CustomizeModalProps {
  progress: PlayerProgress;
  christmasStatus: ChristmasFirstStatus;
  onSelectOrUnlock: (kind: UnlockKind, id: string, payWith?: 'points' | 'amber') => void;
  onClose: () => void;
  onStartGame: () => void;
}

const TAB_CONFIG: {
  id: UnlockKind;
  label: string;
  activeClass: string;
  selectedCardClass: string;
  equippedTextClass: string;
}[] = [
  {
    id: 'outfit',
    label: 'Avatars',
    activeClass: 'bg-[#2A9D8F] text-[#FFF8EB]',
    selectedCardClass: 'bg-[#DDF5F0] shadow-[0_3px_0_#2B1B14]',
    equippedTextClass: 'text-[#186A5E]',
  },
  {
    id: 'dino',
    label: 'Dino Skins',
    activeClass: 'bg-[#E85D3F] text-[#FFF8EB]',
    selectedCardClass: 'bg-[#FFE5DD] shadow-[0_3px_0_#2B1B14]',
    equippedTextClass: 'text-[#B83B24]',
  },
  {
    id: 'vehicle',
    label: 'Rideables',
    activeClass: 'bg-[#805AD5] text-[#FFF8EB]',
    selectedCardClass: 'bg-[#EDE4FF] shadow-[0_3px_0_#2B1B14]',
    equippedTextClass: 'text-[#553C9A]',
  },
  {
    id: 'vehicleSkin',
    label: 'Ride Skins',
    activeClass: 'bg-[#D97706] text-[#FFF8EB]',
    selectedCardClass: 'bg-[#FEF3C7] shadow-[0_3px_0_#2B1B14]',
    equippedTextClass: 'text-[#92400E]',
  },
];

export function CustomizeModal({
  progress,
  christmasStatus,
  onSelectOrUnlock,
  onClose,
  onStartGame,
}: CustomizeModalProps) {
  const [tab, setTab] = useState<UnlockKind>('outfit');
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const outfit = getOutfitById(progress.selectedOutfit);
  const dinoSkin = getDinoSkinById(progress.selectedDino);
  const vehicle = getRideableById(progress.selectedVehicle);
  const vehicleSkin = getRideableSkinById(progress.selectedVehicleSkin);
  const showRidePreview = tab === 'vehicle' || tab === 'vehicleSkin';

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += prefersReduced ? dt * 0.25 : dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 440;
      const h = canvas.clientHeight || 168;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#6EC1CA');
      sky.addColorStop(0.58, '#FFD8A8');
      sky.addColorStop(1, '#E5AE62');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#FFF5D6';
      ctx.beginPath();
      ctx.arc(w * 0.82, 42, 26, 0, Math.PI * 2);
      ctx.fill();

      const groundY = h - 30;
      ctx.fillStyle = '#D87551';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, groundY);
      ctx.lineTo(w * 0.16, groundY - 48);
      ctx.lineTo(w * 0.4, groundY - 48);
      ctx.lineTo(w * 0.48, groundY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#C96144';
      ctx.beginPath();
      ctx.moveTo(w * 0.58, groundY);
      ctx.lineTo(w * 0.68, groundY - 36);
      ctx.lineTo(w * 0.88, groundY - 36);
      ctx.lineTo(w * 0.96, groundY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#E5AE62';
      ctx.fillRect(0, groundY, w, 30);
      ctx.fillStyle = '#B86A3B';
      ctx.fillRect(0, groundY + 14, w, 16);
      ctx.strokeStyle = '#2B1B14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      drawDino(
        ctx,
        w * 0.34,
        groundY,
        t * 5.2,
        0.12 + Math.sin(t * 3) * 0.08,
        dinoSkin,
        0.68
      );

      const runnerX = w * 0.66;
      const rideLift = showRidePreview ? vehicle.riderOffsetY * 0.85 : 0;
      if (showRidePreview) {
        drawRideable(ctx, runnerX, groundY, 0, vehicle, vehicleSkin, t, false);
      }
      drawRunner(
        ctx,
        runnerX,
        groundY,
        rideLift,
        showRidePreview ? t * 2.2 : t * 8.2,
        true,
        false,
        0.92,
        0.92,
        outfit,
        { time: t }
      );

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [outfit, dinoSkin, vehicle, vehicleSkin, showRidePreview]);

  const activeTabMeta = TAB_CONFIG.find((t) => t.id === tab) ?? TAB_CONFIG[0];

  const getTabCount = (id: UnlockKind) => {
    if (id === 'outfit') return RUNNER_OUTFITS.length;
    if (id === 'dino') return DINO_SKINS.length;
    if (id === 'vehicle') return RIDEABLE_ITEMS.length;
    return RIDEABLE_SKINS.length;
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >
      <div className="comic-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="customize-title" className="font-display text-2xl font-bold text-[#2B1B14] sm:text-3xl">
              Customize Characters
            </h2>
            <p className="text-xs font-bold text-[#6E4C3B] sm:text-sm">
              Unlock avatars, dinos, goofy rideables & skins using points or stars.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border-2 border-[#2B1B14] bg-[#FFEBC2] px-3 py-1.5 font-display text-sm font-bold text-[#2B1B14] tabular-nums sm:text-base">
            <span>{Math.round(progress.pointsBank)} pts</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1">
              <AmberIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              {Math.round(progress.amberBank)}
            </span>
          </div>
        </div>

        {/* Live Preview Canvas */}
        <div className="mt-2.5 shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#2B1B14]">
          <canvas
            ref={previewRef}
            className="block h-[126px] w-full sm:h-[144px]"
            aria-label={
              showRidePreview
                ? `Preview of ${outfit.name} riding ${vehicle.name} with ${vehicleSkin.name} paint`
                : `Preview of ${outfit.name} runner and ${dinoSkin.name} dinosaur`
            }
          />
        </div>

        {/* Tabs */}
        <div
          className="mt-3 flex flex-wrap gap-1.5 sm:gap-2"
          role="tablist"
          aria-label="Customization category"
        >
          {TAB_CONFIG.map((meta) => (
            <button
              key={meta.id}
              type="button"
              role="tab"
              aria-selected={tab === meta.id}
              onClick={() => setTab(meta.id)}
              className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3.5 sm:py-2 sm:text-sm ${
                tab === meta.id
                  ? meta.activeClass
                  : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
              }`}
            >
              {meta.label} ({getTabCount(meta.id)})
            </button>
          ))}
        </div>

        {showRidePreview && (
          <p className="mt-2 text-xs font-extrabold text-[#553C9A]">
            Tip: Press ↑ + ↓ together (or tap Ride) during a run to zoom on your {vehicle.name}!
          </p>
        )}

        {/* Grid */}
        <div className="mt-2.5 grid flex-1 grid-cols-2 gap-2 overflow-y-auto pr-1 pb-1 sm:grid-cols-3 sm:gap-2.5">
          {(tab === 'outfit'
            ? RUNNER_OUTFITS
            : tab === 'dino'
              ? DINO_SKINS
              : tab === 'vehicle'
                ? RIDEABLE_ITEMS
                : RIDEABLE_SKINS
          ).map((item) => {
            const unlocked =
              tab === 'outfit'
                ? progress.unlockedOutfits.includes(item.id)
                : tab === 'dino'
                  ? progress.unlockedDinos.includes(item.id)
                  : tab === 'vehicle'
                    ? progress.unlockedVehicles.includes(item.id)
                    : progress.unlockedVehicleSkins.includes(item.id);
            const selected =
              tab === 'outfit'
                ? progress.selectedOutfit === item.id
                : tab === 'dino'
                  ? progress.selectedDino === item.id
                  : tab === 'vehicle'
                    ? progress.selectedVehicle === item.id
                    : progress.selectedVehicleSkin === item.id;

            const exclusive = 'exclusive' in item ? item.exclusive : undefined;
            const milestoneScore = 'milestoneScore' in item ? item.milestoneScore : undefined;
            const isChristmasExclusive = exclusive === 'christmasFirst';
            const isMilestoneExclusive = exclusive === 'milestone';
            const isExclusive = isChristmasExclusive || isMilestoneExclusive;
            const canBuyPts = progress.pointsBank >= item.cost;
            const canBuyAmber = item.amberCost > 0 && progress.amberBank >= item.amberCost;

            const swatches: [string, string, string] | null =
              'tunic' in item
                ? [item.tunic, item.accent, item.vest]
                : 'body' in item
                  ? [item.body, item.crest, item.belly]
                  : 'primary' in item
                    ? [item.primary, item.secondary, item.wheel]
                    : null;

            const tagline = 'tagline' in item ? item.tagline : null;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-1.5 rounded-2xl border-[2.5px] border-[#2B1B14] p-2.5 text-left ${
                  selected
                    ? activeTabMeta.selectedCardClass
                    : isExclusive
                      ? 'bg-[#FFF3E6]'
                      : unlocked
                        ? 'bg-[#FFFBF2]'
                        : 'bg-[#F5ECE0]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    {swatches ? (
                      <>
                        <span
                          className="h-5 w-5 rounded-full border-2 border-[#2B1B14]"
                          style={{ backgroundColor: swatches[0] }}
                          aria-hidden="true"
                        />
                        <span
                          className="h-4 w-4 rounded-full border-2 border-[#2B1B14]"
                          style={{ backgroundColor: swatches[1] }}
                          aria-hidden="true"
                        />
                        <span
                          className="h-3.5 w-3.5 rounded-full border-2 border-[#2B1B14]"
                          style={{ backgroundColor: swatches[2] }}
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <span
                        className="inline-flex h-5 items-center rounded-md border-2 border-[#2B1B14] px-1.5 font-display text-[10px] font-bold uppercase text-[#553C9A]"
                        style={{ backgroundColor: '#EDE4FF' }}
                        aria-hidden="true"
                      >
                        Ride
                      </span>
                    )}
                    {isExclusive && unlocked && (
                      <span className="ml-auto text-[10px] font-extrabold uppercase tracking-wide text-[#B56E0E]">
                        Exclusive
                      </span>
                    )}
                  </div>
                  <div className="font-display mt-1 text-sm font-bold leading-tight text-[#2B1B14] sm:text-base">
                    {item.name}
                  </div>
                  {tagline && (
                    <div className="mt-0.5 text-[11px] font-bold leading-tight text-[#6E4C3B]">
                      {tagline}
                    </div>
                  )}
                </div>

                {selected ? (
                  <span className={`font-display text-xs font-bold ${activeTabMeta.equippedTextClass}`}>
                    ✓ Equipped
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectOrUnlock(tab, item.id)}
                    aria-label={`Equip ${item.name}`}
                    className="comic-button-secondary font-display w-full cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold"
                  >
                    Equip
                  </button>
                ) : isMilestoneExclusive ? (
                  <div className="rounded-xl border-2 border-[#2B1B14] bg-[#FFE08A] px-2 py-1.5 text-center text-[11px] font-extrabold leading-tight text-[#2B1B14]">
                    ★ Reach {(milestoneScore ?? 500).toLocaleString()} pts
                  </div>
                ) : isChristmasExclusive ? (
                  <div className="rounded-xl border-2 border-[#2B1B14] bg-[#FFD166] px-2 py-1.5 text-center text-[11px] font-extrabold leading-tight text-[#2B1B14]">
                    {christmasStatus.claimed && !christmasStatus.isMe
                      ? `Won by ${christmasStatus.winnerName}`
                      : '1st to 10,000 pts'}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      disabled={!canBuyPts}
                      onClick={() => onSelectOrUnlock(tab, item.id, 'points')}
                      aria-label={`Unlock ${item.name} for ${item.cost} points`}
                      className={`font-display w-full rounded-xl border-2 border-[#2B1B14] px-2 py-1 text-xs font-bold tabular-nums ${
                        canBuyPts
                          ? 'cursor-pointer bg-[#FFE5B3] text-[#2B1B14] hover:bg-[#FFD166]'
                          : 'cursor-not-allowed bg-[#E5DACB] text-[#6E5B4B]'
                      }`}
                    >
                      {item.cost} pts
                    </button>
                    <button
                      type="button"
                      disabled={!canBuyAmber}
                      onClick={() => onSelectOrUnlock(tab, item.id, 'amber')}
                      aria-label={`Unlock ${item.name} for ${item.amberCost} stars`}
                      className={`font-display flex w-full items-center justify-center gap-1 rounded-xl border-2 border-[#2B1B14] px-2 py-1 text-xs font-bold tabular-nums ${
                        canBuyAmber
                          ? 'cursor-pointer bg-[#F4A236] text-[#2B1B14] hover:bg-[#FFD166]'
                          : 'cursor-not-allowed bg-[#E5DACB] text-[#6E5B4B]'
                      }`}
                    >
                      <AmberIcon className="h-3.5 w-3.5" />
                      {item.amberCost}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-3 border-t-2 border-[#2B1B14]/15 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="comic-button-secondary font-display cursor-pointer rounded-xl px-5 py-2.5 text-base font-bold"
          >
            Back
          </button>
          <button
            type="button"
            onClick={onStartGame}
            className="comic-button-primary font-display cursor-pointer rounded-xl px-6 py-2.5 text-base font-bold"
          >
            Start Game
          </button>
        </div>
      </div>
    </div>
  );
}

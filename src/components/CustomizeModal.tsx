import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DINO_SKINS,
  RIDEABLE_ITEMS,
  RIDEABLE_SKINS,
  RUNNER_OUTFITS,
  TRAIL_EFFECTS,
  getDinoSkinById,
  getItemRarity,
  getOutfitById,
  getRideableById,
  getRideableSkinById,
  type ItemRarity,
} from '../game/catalog';
import {
  CRATE_COST_AMBER,
  CRATE_COST_POINTS,
  getLockedPurchasableItems,
  type CrateOpenResult,
} from '../game/crates';
import { gameAudio } from '../game/audio';
import { drawDino, drawRideable, drawRunner } from '../game/renderer';
import type { ChristmasFirstStatus } from '../game/firebase';
import type { PlayerProgress, UnlockKind } from '../game/storage';
import {
  getNextUpgradeCost,
  getTotalUpgradeLevels,
  MAX_UPGRADE_LEVEL,
  UPGRADE_DEFINITIONS,
  type UpgradeId,
} from '../game/upgrades';
import {
  AmberIcon,
  BoltIcon,
  GiftIcon,
  MagnetIcon,
  RocketIcon,
  ShieldIcon,
  ShuffleIcon,
} from './GameIcons';

interface CustomizeModalProps {
  progress: PlayerProgress;
  christmasStatus: ChristmasFirstStatus;
  onSelectOrUnlock: (kind: UnlockKind, id: string, payWith?: 'points' | 'amber') => void;
  onOpenCrate: (payWith: 'points' | 'amber') => CrateOpenResult | null;
  onPurchaseUpgrade: (upgradeId: UpgradeId) => void;
  onRandomize: () => void;
  onClose: () => void;
  onStartGame: () => void;
}

type CustomizeTab = UnlockKind | 'upgrades';

type ShopFilter = 'all' | 'owned' | 'locked';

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
  {
    id: 'trail',
    label: 'Trails',
    activeClass: 'bg-[#0EA5E9] text-[#FFF8EB]',
    selectedCardClass: 'bg-[#E0F2FE] shadow-[0_3px_0_#2B1B14]',
    equippedTextClass: 'text-[#0369A1]',
  },
];

const RARITY_STYLES: Record<ItemRarity, { label: string; className: string }> = {
  starter: { label: 'Starter', className: 'bg-[#E5DACB] text-[#4A3227]' },
  common: { label: 'Common', className: 'bg-[#D1FAE5] text-[#065F46]' },
  rare: { label: 'Rare', className: 'bg-[#DBEAFE] text-[#1E40AF]' },
  epic: { label: 'Epic', className: 'bg-[#EDE9FE] text-[#5B21B6]' },
  legendary: { label: 'Legend', className: 'bg-[#FEF08A] text-[#854D0E]' },
  exclusive: { label: 'Exclusive', className: 'bg-[#FFD166] text-[#2B1B14]' },
};

const KIND_LABELS: Record<UnlockKind, string> = {
  outfit: 'Avatar',
  dino: 'Dino Skin',
  vehicle: 'Rideable',
  vehicleSkin: 'Ride Skin',
  trail: 'Trail',
};

export function CustomizeModal({
  progress,
  christmasStatus,
  onSelectOrUnlock,
  onOpenCrate,
  onPurchaseUpgrade,
  onRandomize,
  onClose,
  onStartGame,
}: CustomizeModalProps) {
  const [tab, setTab] = useState<CustomizeTab>('outfit');
  const [filter, setFilter] = useState<ShopFilter>('all');
  const [cratePhase, setCratePhase] = useState<'idle' | 'shaking' | 'revealed'>('idle');
  const [crateResult, setCrateResult] = useState<CrateOpenResult | null>(null);
  const [lastCratePay, setLastCratePay] = useState<'points' | 'amber'>('points');
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const crateTimerRef = useRef<number | null>(null);

  const outfit = getOutfitById(progress.selectedOutfit);
  const dinoSkin = getDinoSkinById(progress.selectedDino);
  const vehicle = getRideableById(progress.selectedVehicle);
  const vehicleSkin = getRideableSkinById(progress.selectedVehicleSkin);
  const showRidePreview = tab === 'vehicle' || tab === 'vehicleSkin';

  const lockedCrateCount = useMemo(
    () => getLockedPurchasableItems(progress).length,
    [progress]
  );

  const totalCatalogCount =
    RUNNER_OUTFITS.length +
    DINO_SKINS.length +
    RIDEABLE_ITEMS.length +
    RIDEABLE_SKINS.length +
    TRAIL_EFFECTS.length;
  const totalOwnedCount =
    progress.unlockedOutfits.length +
    progress.unlockedDinos.length +
    progress.unlockedVehicles.length +
    progress.unlockedVehicleSkins.length +
    progress.unlockedTrails.length;

  const canAffordCratePts = progress.pointsBank >= CRATE_COST_POINTS;
  const canAffordCrateAmber = progress.amberBank >= CRATE_COST_AMBER;

  useEffect(() => {
    return () => {
      if (crateTimerRef.current !== null) {
        window.clearTimeout(crateTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (cratePhase === 'revealed') {
          setCratePhase('idle');
          setCrateResult(null);
        } else if (cratePhase === 'idle') {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cratePhase, onClose]);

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
  const isUpgradesTab = tab === 'upgrades';
  const totalUpgradeLevels = getTotalUpgradeLevels(progress.upgrades);
  const maxUpgradeLevels = UPGRADE_DEFINITIONS.length * MAX_UPGRADE_LEVEL;

  const getTabCount = (id: UnlockKind) => {
    if (id === 'outfit') return RUNNER_OUTFITS.length;
    if (id === 'dino') return DINO_SKINS.length;
    if (id === 'vehicle') return RIDEABLE_ITEMS.length;
    if (id === 'vehicleSkin') return RIDEABLE_SKINS.length;
    return TRAIL_EFFECTS.length;
  };

  const isOwned = (kind: UnlockKind, id: string) =>
    kind === 'outfit'
      ? progress.unlockedOutfits.includes(id)
      : kind === 'dino'
        ? progress.unlockedDinos.includes(id)
        : kind === 'vehicle'
          ? progress.unlockedVehicles.includes(id)
          : kind === 'vehicleSkin'
            ? progress.unlockedVehicleSkins.includes(id)
            : progress.unlockedTrails.includes(id);

  const rawItems =
    tab === 'outfit'
      ? RUNNER_OUTFITS
      : tab === 'dino'
        ? DINO_SKINS
        : tab === 'vehicle'
          ? RIDEABLE_ITEMS
          : tab === 'vehicleSkin'
            ? RIDEABLE_SKINS
            : TRAIL_EFFECTS;

  const visibleItems = isUpgradesTab
    ? []
    : rawItems.filter((item) => {
        const owned = isOwned(tab, item.id);
        if (filter === 'owned') return owned;
        if (filter === 'locked') return !owned;
        return true;
      });

  const handleOpenCrateClick = (payWith: 'points' | 'amber') => {
    const result = onOpenCrate(payWith);
    if (!result) return;
    setLastCratePay(payWith);
    setCrateResult(result);
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isHigh =
      result.isJackpot ||
      result.item.rarity === 'epic' ||
      result.item.rarity === 'legendary';
    if (prefersReduced) {
      setCratePhase('revealed');
      gameAudio.playCrateReveal(isHigh);
      return;
    }
    setCratePhase('shaking');
    gameAudio.playCrateShake();
    if (crateTimerRef.current !== null) {
      window.clearTimeout(crateTimerRef.current);
    }
    crateTimerRef.current = window.setTimeout(() => {
      crateTimerRef.current = null;
      setCratePhase('revealed');
      gameAudio.playCrateReveal(isHigh);
    }, 520);
  };

  const handleEquipCrateReward = () => {
    if (!crateResult || crateResult.isJackpot) return;
    onSelectOrUnlock(crateResult.item.kind, crateResult.item.id);
    setTab(crateResult.item.kind);
    setFilter('all');
    setCratePhase('idle');
    setCrateResult(null);
  };

  const closeCrateOverlay = () => {
    setCratePhase('idle');
    setCrateResult(null);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >
      <div className="comic-panel relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 id="customize-title" className="font-display text-2xl font-bold text-[#2B1B14] sm:text-3xl">
              Customize
            </h2>
            <p className="text-xs font-bold text-[#6E4C3B] sm:text-sm">
              {totalOwnedCount}/{totalCatalogCount} unlocked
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
        <div className="mt-2 shrink-0 overflow-hidden rounded-2xl border-[3px] border-[#2B1B14]">
          <canvas
            ref={previewRef}
            className="block h-[112px] w-full sm:h-[132px]"
            aria-label={
              showRidePreview
                ? `Preview of ${outfit.name} riding ${vehicle.name} with ${vehicleSkin.name} paint`
                : `Preview of ${outfit.name} runner and ${dinoSkin.name} dinosaur`
            }
          />
        </div>

        {/* Repeatable Mystery Crate Strip */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[2.5px] border-[#2B1B14] bg-[#FFF0CC] px-3 py-2">
          <div className="flex items-center gap-2">
            <GiftIcon className="h-6 w-6 shrink-0" />
            <div className="leading-tight">
              <div className="font-display text-sm font-bold text-[#2B1B14]">
                Mystery Crate
              </div>
              <div className="text-[11px] font-bold text-[#6E4C3B]">
                {lockedCrateCount > 0
                  ? `${lockedCrateCount} unowned · No duplicates!`
                  : 'All shop items owned · Bonus jackpot!'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canAffordCratePts || cratePhase !== 'idle'}
              onClick={() => handleOpenCrateClick('points')}
              aria-label={`Open Mystery Crate for ${CRATE_COST_POINTS} points`}
              className={`font-display rounded-xl border-2 border-[#2B1B14] px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                canAffordCratePts && cratePhase === 'idle'
                  ? 'cursor-pointer bg-[#FFE5B3] text-[#2B1B14] hover:bg-[#FFD166]'
                  : 'cursor-not-allowed bg-[#E5DACB] text-[#6E5B4B]'
              }`}
            >
              {CRATE_COST_POINTS} pts
            </button>
            <button
              type="button"
              disabled={!canAffordCrateAmber || cratePhase !== 'idle'}
              onClick={() => handleOpenCrateClick('amber')}
              aria-label={`Open Mystery Crate for ${CRATE_COST_AMBER} stars`}
              className={`font-display inline-flex items-center gap-1 rounded-xl border-2 border-[#2B1B14] px-3 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                canAffordCrateAmber && cratePhase === 'idle'
                  ? 'cursor-pointer bg-[#F4A236] text-[#2B1B14] hover:bg-[#FFD166]'
                  : 'cursor-not-allowed bg-[#E5DACB] text-[#6E5B4B]'
              }`}
            >
              <AmberIcon className="h-3.5 w-3.5" />
              {CRATE_COST_AMBER}
            </button>
          </div>
        </div>

        {/* Category Tabs + Owned/Locked Filter Row */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap gap-1.5"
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
                className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
                  tab === meta.id
                    ? meta.activeClass
                    : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
                }`}
              >
                {meta.label} ({getTabCount(meta.id)})
              </button>
            ))}
            <button
              type="button"
              role="tab"
              aria-selected={isUpgradesTab}
              onClick={() => setTab('upgrades')}
              className={`font-display inline-flex cursor-pointer items-center gap-1 rounded-xl border-[2.5px] border-[#2B1B14] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${
                isUpgradesTab
                  ? 'bg-[#B45309] text-[#FFF8EB]'
                  : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
              }`}
            >
              <BoltIcon className="h-3.5 w-3.5" />
              <span>Upgrades ({totalUpgradeLevels}/{maxUpgradeLevels})</span>
            </button>
          </div>

          {!isUpgradesTab && (
            <div
              className="inline-flex rounded-xl border-2 border-[#2B1B14] bg-[#F5ECE0] p-0.5"
              role="group"
              aria-label="Filter items"
            >
              {(['all', 'owned', 'locked'] as ShopFilter[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={filter === mode}
                  onClick={() => setFilter(mode)}
                  className={`font-display cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold capitalize transition-colors ${
                    filter === mode
                      ? 'bg-[#2B1B14] text-[#FFF8EB]'
                      : 'text-[#4A3227] hover:bg-[#FFE4B5]/70'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          )}
        </div>

        {showRidePreview && (
          <p className="mt-1.5 text-xs font-extrabold text-[#553C9A]">
            {vehicle.name} · <strong>{vehicle.perk.label}</strong>
          </p>
        )}

        {isUpgradesTab ? (
          <div className="mt-2.5 grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-1 pb-1 sm:grid-cols-2">
            {UPGRADE_DEFINITIONS.map((def) => {
              const level = progress.upgrades[def.id] ?? 0;
              const isMax = level >= MAX_UPGRADE_LEVEL;
              const cost = getNextUpgradeCost(def.id, level);
              const canBuy = cost !== null && progress.amberBank >= cost;
              const icon =
                def.id === 'magnet' ? (
                  <MagnetIcon className="h-6 w-6" />
                ) : def.id === 'shield' ? (
                  <ShieldIcon className="h-6 w-6" />
                ) : def.id === 'rocket' ? (
                  <RocketIcon className="h-6 w-6" />
                ) : (
                  <BoltIcon className="h-6 w-6" />
                );

              return (
                <div
                  key={def.id}
                  className="flex flex-col justify-between gap-2.5 rounded-2xl border-[2.5px] border-[#2B1B14] p-3 text-left shadow-[0_3px_0_rgba(43,27,20,0.22)]"
                  style={{ backgroundColor: isMax ? '#FFF3C4' : def.tintBg }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#2B1B14] bg-[#FFF8EB]">
                          {icon}
                        </span>
                        <div>
                          <div className="font-display text-base font-bold leading-tight text-[#2B1B14]">
                            {def.name}
                          </div>
                          <div className="text-[11px] font-bold text-[#5A3D2E]">
                            {def.tagline}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg border-2 border-[#2B1B14] bg-[#FFF8EB] px-2 py-0.5 font-display text-xs font-bold text-[#2B1B14] tabular-nums">
                        Lv {level}/{MAX_UPGRADE_LEVEL}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-1" aria-hidden="true">
                      {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                        <span
                          key={idx}
                          className="h-2.5 flex-1 rounded-full border-2 border-[#2B1B14]"
                          style={{
                            backgroundColor: idx < level ? def.color : 'rgba(255,248,235,0.75)',
                          }}
                        />
                      ))}
                    </div>

                    <div className="mt-2 text-xs font-extrabold text-[#2B1B14]">
                      {level > 0 ? (
                        <span>Now: {def.formatLevelEffect(level)}</span>
                      ) : (
                        <span className="text-[#6E4C3B]">Not upgraded yet</span>
                      )}
                      {!isMax && (
                        <div className="mt-0.5 text-[11px] font-bold text-[#5A3D2E]">
                          Next: {def.formatLevelEffect(level + 1)}
                        </div>
                      )}
                    </div>
                  </div>

                  {isMax ? (
                    <div className="rounded-xl border-2 border-[#2B1B14] bg-[#FFD166] py-1.5 text-center font-display text-xs font-bold text-[#2B1B14]">
                      ★ MAXED OUT
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onPurchaseUpgrade(def.id)}
                      aria-label={`Upgrade ${def.name} to level ${level + 1} for ${cost} stars`}
                      className={`font-display flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#2B1B14] py-2 text-xs font-bold tabular-nums transition-colors sm:text-sm ${
                        canBuy
                          ? 'cursor-pointer bg-[#F4A236] text-[#2B1B14] hover:bg-[#FFD166]'
                          : 'cursor-not-allowed bg-[#E5DACB] text-[#6E5B4B]'
                      }`}
                    >
                      <span>Upgrade</span>
                      <span className="inline-flex items-center gap-0.5">
                        <AmberIcon className="h-3.5 w-3.5" />
                        {cost}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
        <div className="mt-2 grid flex-1 grid-cols-2 gap-2 overflow-y-auto pr-1 pb-1 sm:grid-cols-3 sm:gap-2.5">
          {visibleItems.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2B1B14]/25 bg-[#FFFBF2] py-8 text-center">
              <p className="font-display text-base font-bold text-[#4A3227]">
                {filter === 'locked' ? 'Everything unlocked in this tab!' : 'No items match this filter yet.'}
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="comic-button-secondary font-display mt-2 cursor-pointer rounded-xl px-4 py-1.5 text-xs font-bold"
              >
                Show All
              </button>
            </div>
          ) : (
            visibleItems.map((item) => {
              const unlocked = isOwned(tab, item.id);
              const selected =
                tab === 'outfit'
                  ? progress.selectedOutfit === item.id
                  : tab === 'dino'
                    ? progress.selectedDino === item.id
                    : tab === 'vehicle'
                      ? progress.selectedVehicle === item.id
                      : tab === 'vehicleSkin'
                        ? progress.selectedVehicleSkin === item.id
                        : progress.selectedTrail === item.id;

              const exclusive = 'exclusive' in item ? item.exclusive : undefined;
              const milestoneScore = 'milestoneScore' in item ? item.milestoneScore : undefined;
              const isChristmasExclusive = exclusive === 'christmasFirst';
              const isMilestoneExclusive = exclusive === 'milestone';
              const isExclusive = isChristmasExclusive || isMilestoneExclusive;
              const canBuyPts = progress.pointsBank >= item.cost;
              const canBuyAmber = item.amberCost > 0 && progress.amberBank >= item.amberCost;
              const rarity = getItemRarity(item.cost, exclusive);
              const rarityMeta = RARITY_STYLES[rarity];

              const swatches: [string, string, string] | null =
                'tunic' in item
                  ? [item.tunic, item.accent, item.vest]
                  : 'body' in item
                    ? [item.body, item.crest, item.belly]
                    : 'primary' in item
                      ? [item.primary, item.secondary, item.wheel]
                      : 'colors' in item
                        ? [
                            item.colors[0],
                            item.colors[1] ?? item.colors[0],
                            item.colors[2] ?? item.colors[0],
                          ]
                        : null;

              const perk = 'perk' in item ? item.perk : null;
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
                          className="inline-flex h-5 items-center rounded-md border-2 border-[#2B1B14] bg-[#EDE4FF] px-1.5 font-display text-[10px] font-bold uppercase text-[#553C9A]"
                          aria-hidden="true"
                        >
                          Ride
                        </span>
                      )}
                      <span
                        className={`ml-auto rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${rarityMeta.className}`}
                      >
                        {rarityMeta.label}
                      </span>
                    </div>
                    <div className="font-display mt-1 text-sm font-bold leading-tight text-[#2B1B14] sm:text-base">
                      {item.name}
                    </div>
                    {perk ? (
                      <div className="mt-0.5 text-[11px] font-extrabold leading-tight text-[#553C9A]">
                        {perk.label} · <span className="text-[#6E4C3B]">{perk.detail}</span>
                      </div>
                    ) : (
                      tagline && (
                        <div className="mt-0.5 text-[11px] font-bold leading-tight text-[#6E4C3B]">
                          {tagline}
                        </div>
                      )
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
            })
          )}
        </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#2B1B14]/15 pt-3">
          <button
            type="button"
            onClick={onRandomize}
            aria-label="Randomize unlocked avatar, dino skin, rideable, and paint"
            className="comic-button-secondary font-display inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EDE4FF] px-3.5 py-2 text-sm font-bold text-[#3B2667] hover:bg-[#DDD0FF] sm:px-4 sm:py-2.5"
          >
            <ShuffleIcon className="h-4 w-4" />
            <span>Randomize</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="comic-button-secondary font-display cursor-pointer rounded-xl px-4 py-2 text-sm font-bold sm:px-5 sm:py-2.5 sm:text-base"
            >
              Back
            </button>
            <button
              type="button"
              onClick={onStartGame}
              className="comic-button-primary font-display cursor-pointer rounded-xl px-5 py-2 text-sm font-bold sm:px-6 sm:py-2.5 sm:text-base"
            >
              Start Game
            </button>
          </div>
        </div>

        {/* Mystery Crate Reveal Overlay */}
        {cratePhase !== 'idle' && crateResult && (
          <div
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#2B1B14]/70 p-4"
            role="status"
            aria-live="polite"
          >
            {cratePhase === 'shaking' ? (
              <div className="flex flex-col items-center gap-3">
                <div className="anim-crate-shake flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-[#2B1B14] bg-[#FFD166] shadow-[0_8px_0_#2B1B14]">
                  <GiftIcon className="h-16 w-16" />
                </div>
                <p className="font-display text-2xl font-bold text-[#FFF8EB] hud-text-stroke-sm">
                  Opening Crate...
                </p>
              </div>
            ) : crateResult.isJackpot ? (
              <div className="comic-panel anim-crate-reveal flex w-full max-w-xs flex-col items-center rounded-3xl p-5 text-center">
                <span className="rounded-lg bg-[#FEF08A] px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide text-[#854D0E]">
                  Jackpot Bonus!
                </span>
                <div className="mt-3 flex h-20 w-20 items-center justify-center rounded-2xl border-[3px] border-[#2B1B14] bg-[#FFEBC2]">
                  <AmberIcon className="h-11 w-11" />
                </div>
                <h3 className="font-display mt-3 text-2xl font-bold text-[#2B1B14]">
                  {crateResult.bonusPoints > 0
                    ? `+${crateResult.bonusPoints} pts`
                    : `+${crateResult.bonusAmber} stars`}
                </h3>
                <p className="mt-1 text-xs font-bold text-[#6E4C3B]">
                  You already own every shop cosmetic!
                </p>
                <div className="mt-4 flex w-full gap-2">
                  <button
                    type="button"
                    onClick={closeCrateOverlay}
                    className="comic-button-primary font-display flex-1 cursor-pointer rounded-xl py-2 text-sm font-bold"
                  >
                    Awesome!
                  </button>
                </div>
              </div>
            ) : (
              <div className="comic-panel anim-crate-reveal flex w-full max-w-xs flex-col items-center rounded-3xl p-5 text-center">
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-extrabold uppercase tracking-wide ${
                    RARITY_STYLES[crateResult.item.rarity].className
                  }`}
                >
                  {RARITY_STYLES[crateResult.item.rarity].label} {KIND_LABELS[crateResult.item.kind]}
                </span>

                <div className="mt-3 flex h-20 w-20 items-center justify-center gap-1.5 rounded-2xl border-[3px] border-[#2B1B14] bg-[#FFF3DB]">
                  {crateResult.item.swatches ? (
                    crateResult.item.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-5 w-5 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                    ))
                  ) : (
                    <GiftIcon className="h-11 w-11" />
                  )}
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold leading-tight text-[#2B1B14]">
                  {crateResult.item.name}
                </h3>
                {crateResult.item.perkLabel ? (
                  <p className="mt-1 text-xs font-extrabold text-[#553C9A]">
                    {crateResult.item.perkLabel}
                  </p>
                ) : (
                  <p className="mt-1 text-xs font-bold text-[#6E4C3B]">
                    Unlocked! {crateResult.remainingLocked} left in crates.
                  </p>
                )}

                <div className="mt-4 flex w-full flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleEquipCrateReward}
                    className="comic-button-primary font-display w-full cursor-pointer rounded-xl py-2.5 text-sm font-bold"
                  >
                    Equip Now
                  </button>
                  <div className="flex gap-2">
                    {(lastCratePay === 'points'
                      ? progress.pointsBank >= CRATE_COST_POINTS
                      : progress.amberBank >= CRATE_COST_AMBER) && (
                      <button
                        type="button"
                        onClick={() => handleOpenCrateClick(lastCratePay)}
                        className="comic-button-secondary font-display flex-1 cursor-pointer rounded-xl bg-[#FFD166] py-2 text-xs font-bold"
                      >
                        Open Another
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={closeCrateOverlay}
                      className="comic-button-secondary font-display flex-1 cursor-pointer rounded-xl py-2 text-xs font-bold"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

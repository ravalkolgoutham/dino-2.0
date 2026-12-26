import { useEffect, useRef, useState } from 'react';
import {
  DINO_SKINS,
  RUNNER_OUTFITS,
  getDinoSkinById,
  getOutfitById,
} from '../game/catalog';
import { drawDino, drawRunner } from '../game/renderer';
import type { PlayerProgress } from '../game/storage';
import { AmberIcon } from './GameIcons';

interface CustomizeModalProps {
  progress: PlayerProgress;
  onSelectOrUnlock: (kind: 'outfit' | 'dino', id: string) => void;
  onClose: () => void;
  onStartGame: () => void;
}

export function CustomizeModal({
  progress,
  onSelectOrUnlock,
  onClose,
  onStartGame,
}: CustomizeModalProps) {
  const [tab, setTab] = useState<'outfit' | 'dino'>('outfit');
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const outfit = getOutfitById(progress.selectedOutfit);
  const dinoSkin = getDinoSkinById(progress.selectedDino);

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

      // Sunlit canyon miniature backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#6EC1CA');
      sky.addColorStop(0.58, '#FFD8A8');
      sky.addColorStop(1, '#E5AE62');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun circle
      ctx.fillStyle = '#FFF5D6';
      ctx.beginPath();
      ctx.arc(w * 0.82, 42, 26, 0, Math.PI * 2);
      ctx.fill();

      // Mesa silhouette
      const groundY = h - 26;
      ctx.fillStyle = '#D87551';
      ctx.beginPath();
      ctx.moveTo(w * 0.08, groundY);
      ctx.lineTo(w * 0.16, groundY - 54);
      ctx.lineTo(w * 0.4, groundY - 54);
      ctx.lineTo(w * 0.48, groundY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#C96144';
      ctx.beginPath();
      ctx.moveTo(w * 0.58, groundY);
      ctx.lineTo(w * 0.68, groundY - 40);
      ctx.lineTo(w * 0.88, groundY - 40);
      ctx.lineTo(w * 0.96, groundY);
      ctx.closePath();
      ctx.fill();

      // Trail floor
      ctx.fillStyle = '#E5AE62';
      ctx.fillRect(0, groundY, w, 26);
      ctx.fillStyle = '#B86A3B';
      ctx.fillRect(0, groundY + 12, w, 14);
      ctx.strokeStyle = '#2B1B14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      // Draw actual T-Rex & Runner using shared renderer functions
      drawDino(
        ctx,
        w * 0.34,
        groundY,
        t * 5.2,
        0.12 + Math.sin(t * 3) * 0.08,
        dinoSkin,
        0.78
      );
      drawRunner(
        ctx,
        w * 0.66,
        groundY,
        0,
        t * 8.2,
        true,
        false,
        1,
        1,
        outfit,
        { time: t }
      );

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [outfit, dinoSkin]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B1B14]/45 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-title"
    >
      <div className="comic-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl p-4 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="customize-title" className="font-display text-2xl font-bold text-[#2B1B14] sm:text-3xl">
              Customize Characters
            </h2>
            <p className="text-xs font-bold text-[#6E4C3B] sm:text-sm">
              Spend points earned during runs to unlock outfits and dinosaur skins.
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#2B1B14] bg-[#FFEBC2] px-3 py-1.5 font-display text-lg font-bold text-[#2B1B14] tabular-nums">
            <AmberIcon className="h-5 w-5" />
            <span>{Math.round(progress.pointsBank)} pts</span>
          </div>
        </div>

        {/* Live Animated Preview Canvas */}
        <div className="mt-3 overflow-hidden rounded-2xl border-[3px] border-[#2B1B14]">
          <canvas
            ref={previewRef}
            className="block h-[140px] w-full sm:h-[164px]"
            aria-label={`Preview of ${outfit.name} runner and ${dinoSkin.name} dinosaur`}
          />
        </div>

        {/* Category Tabs */}
        <div className="mt-4 flex gap-2" role="tablist" aria-label="Customization category">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'outfit'}
            onClick={() => setTab('outfit')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors sm:text-base ${
              tab === 'outfit'
                ? 'bg-[#2A9D8F] text-[#FFF8EB]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Runner Outfits
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'dino'}
            onClick={() => setTab('dino')}
            className={`font-display cursor-pointer rounded-xl border-[2.5px] border-[#2B1B14] px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors sm:text-base ${
              tab === 'dino'
                ? 'bg-[#E85D3F] text-[#FFF8EB]'
                : 'bg-[#FFF3DB] text-[#2B1B14] hover:bg-[#FFE4B5]'
            }`}
          >
            Dino Skins
          </button>
        </div>

        {/* Scrollable Grid */}
        <div className="mt-3 grid flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 sm:gap-3">
          {tab === 'outfit'
            ? RUNNER_OUTFITS.map((item) => {
                const unlocked = progress.unlockedOutfits.includes(item.id);
                const selected = progress.selectedOutfit === item.id;
                const affordable = progress.pointsBank >= item.cost;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!unlocked && !affordable}
                    onClick={() => onSelectOrUnlock('outfit', item.id)}
                    aria-label={
                      selected
                        ? `${item.name}, selected`
                        : unlocked
                          ? `Select ${item.name}`
                          : affordable
                            ? `Unlock ${item.name} for ${item.cost} points`
                            : `${item.name} locked, requires ${item.cost} points`
                    }
                    className={`flex flex-col items-start gap-2 rounded-2xl border-[2.5px] border-[#2B1B14] p-3 text-left transition-transform ${
                      selected
                        ? 'bg-[#DDF5F0] shadow-[0_3px_0_#2B1B14]'
                        : unlocked
                          ? 'cursor-pointer bg-[#FFFBF2] hover:bg-[#FFEFD2]'
                          : affordable
                            ? 'cursor-pointer bg-[#FFF4DC] hover:bg-[#FFE5B3]'
                            : 'cursor-not-allowed bg-[#EDE3D4] opacity-75'
                    }`}
                  >
                    {/* Color swatch bar */}
                    <div className="flex w-full items-center gap-1.5">
                      <span
                        className="h-7 w-7 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.tunic }}
                        aria-hidden="true"
                      />
                      <span
                        className="h-5 w-5 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.accent }}
                        aria-hidden="true"
                      />
                      <span
                        className="h-4 w-4 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.vest }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="w-full">
                      <div className="font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-xs font-extrabold tabular-nums text-[#5A3D2E]">
                        {selected ? (
                          <span className="text-[#186A5E]">✓ Equipped</span>
                        ) : unlocked ? (
                          <span>Tap to equip</span>
                        ) : affordable ? (
                          <span className="text-[#B84522]">Unlock · {item.cost} pts</span>
                        ) : (
                          <span>Locked · {item.cost} pts</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            : DINO_SKINS.map((item) => {
                const unlocked = progress.unlockedDinos.includes(item.id);
                const selected = progress.selectedDino === item.id;
                const affordable = progress.pointsBank >= item.cost;

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!unlocked && !affordable}
                    onClick={() => onSelectOrUnlock('dino', item.id)}
                    aria-label={
                      selected
                        ? `${item.name}, selected`
                        : unlocked
                          ? `Select ${item.name}`
                          : affordable
                            ? `Unlock ${item.name} for ${item.cost} points`
                            : `${item.name} locked, requires ${item.cost} points`
                    }
                    className={`flex flex-col items-start gap-2 rounded-2xl border-[2.5px] border-[#2B1B14] p-3 text-left transition-transform ${
                      selected
                        ? 'bg-[#FFE5DD] shadow-[0_3px_0_#2B1B14]'
                        : unlocked
                          ? 'cursor-pointer bg-[#FFFBF2] hover:bg-[#FFEFD2]'
                          : affordable
                            ? 'cursor-pointer bg-[#FFF4DC] hover:bg-[#FFE5B3]'
                            : 'cursor-not-allowed bg-[#EDE3D4] opacity-75'
                    }`}
                  >
                    <div className="flex w-full items-center gap-1.5">
                      <span
                        className="h-7 w-7 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.body }}
                        aria-hidden="true"
                      />
                      <span
                        className="h-5 w-5 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.crest }}
                        aria-hidden="true"
                      />
                      <span
                        className="h-4 w-4 rounded-full border-2 border-[#2B1B14]"
                        style={{ backgroundColor: item.belly }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="w-full">
                      <div className="font-display text-sm font-bold text-[#2B1B14] sm:text-base">
                        {item.name}
                      </div>
                      <div className="mt-0.5 text-xs font-extrabold tabular-nums text-[#5A3D2E]">
                        {selected ? (
                          <span className="text-[#B83B24]">✓ Equipped</span>
                        ) : unlocked ? (
                          <span>Tap to equip</span>
                        ) : affordable ? (
                          <span className="text-[#B84522]">Unlock · {item.cost} pts</span>
                        ) : (
                          <span>Locked · {item.cost} pts</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t-2 border-[#2B1B14]/15 pt-3">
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

import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomizeModal } from './components/CustomizeModal';
import { GameOverModal } from './components/GameOverModal';
import { HudOverlay } from './components/HudOverlay';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { gameAudio } from './game/audio';
import { getDinoSkinById, getOutfitById } from './game/catalog';
import { renderGame } from './game/renderer';
import {
  createGameState,
  drainSoundEvents,
  startNewRun,
  stepGame,
} from './game/simulation';
import {
  loadProgress,
  saveProgress,
  unlockItem,
  type PlayerProgress,
} from './game/storage';
import { GAME_CONFIG, type GamePhase, type HudSnapshot } from './game/types';

function makeHudSnapshot(
  phase: GamePhase,
  bestScore: number,
  lastRunPointsEarned = 0
): HudSnapshot {
  return {
    phase,
    score: 0,
    bestScore,
    lives: GAME_CONFIG.maxLives,
    maxLives: GAME_CONFIG.maxLives,
    amberCollected: 0,
    obstaclesDodged: 0,
    distanceMeters: 0,
    countdownNumber: 0,
    isNewBest: false,
    lastRunPointsEarned,
    dinoCloseness: 0.14,
    scoreMultiplier: 1,
    multiplierTimer: 0,
    multiplierMax: GAME_CONFIG.multiplierDuration,
    shieldTimer: 0,
    shieldMax: GAME_CONFIG.shieldDuration,
  };
}

export default function App() {
  const initialProgressRef = useRef<PlayerProgress | null>(null);
  if (initialProgressRef.current === null) {
    initialProgressRef.current = loadProgress();
  }

  const [progress, setProgress] = useState<PlayerProgress>(initialProgressRef.current);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [isDuckHeldUI, setIsDuckHeldUI] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() =>
    makeHudSnapshot('title', initialProgressRef.current!.bestScore)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const progressRef = useRef<PlayerProgress>(progress);
  const customizeOpenRef = useRef(false);
  const gameStateRef = useRef(createGameState(initialProgressRef.current.bestScore));
  const lastBankedRunRef = useRef(false);
  const lastRunPointsRef = useRef(0);

  // Unified input state (kept strictly in ref so 60fps loop never re-renders React)
  const inputRef = useRef({
    jumpHeld: false,
    duckHeld: false,
    jumpJustPressed: false,
    duckJustPressed: false,
    touchDuckHeld: false,
  });

  const lastHudKeyRef = useRef('');

  useEffect(() => {
    progressRef.current = progress;
    gameAudio.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    customizeOpenRef.current = customizeOpen;
  }, [customizeOpen]);

  const clearInputs = useCallback(() => {
    inputRef.current.jumpHeld = false;
    inputRef.current.duckHeld = false;
    inputRef.current.jumpJustPressed = false;
    inputRef.current.duckJustPressed = false;
    inputRef.current.touchDuckHeld = false;
    setIsDuckHeldUI(false);
  }, []);

  const syncBodyState = useCallback((phase: GamePhase) => {
    document.body.dataset.state = phase;
  }, []);

  const pushHudIfChanged = useCallback(() => {
    const s = gameStateRef.current;
    const countdownNumber =
      s.phase === 'playing' && s.countdownTimer > 0
        ? Math.min(3, Math.ceil(s.countdownTimer / 0.58))
        : 0;
    const multTick = Math.ceil(s.multiplierTimer * 10);
    const shieldTick = Math.ceil(s.shieldTimer * 10);
    const closeFlag = s.dino.closeness > 0.62 ? 1 : 0;

    const key = [
      s.phase,
      s.score,
      s.bestScore,
      s.lives,
      s.amberCollected,
      s.obstaclesDodged,
      countdownNumber,
      s.isNewBest ? 1 : 0,
      lastRunPointsRef.current,
      closeFlag,
      s.scoreMultiplier,
      multTick,
      shieldTick,
    ].join('|');

    if (key === lastHudKeyRef.current) return;
    lastHudKeyRef.current = key;

    setHud({
      phase: s.phase,
      score: s.score,
      bestScore: s.bestScore,
      lives: s.lives,
      maxLives: GAME_CONFIG.maxLives,
      amberCollected: s.amberCollected,
      obstaclesDodged: s.obstaclesDodged,
      distanceMeters: Math.floor(s.distance * 0.05),
      countdownNumber,
      isNewBest: s.isNewBest,
      lastRunPointsEarned: lastRunPointsRef.current,
      dinoCloseness: s.dino.closeness,
      scoreMultiplier: s.scoreMultiplier,
      multiplierTimer: s.multiplierTimer,
      multiplierMax: GAME_CONFIG.multiplierDuration,
      shieldTimer: s.shieldTimer,
      shieldMax: GAME_CONFIG.shieldDuration,
    });
  }, []);

  const handleStart = useCallback(() => {
    gameAudio.unlock();
    clearInputs();
    setCustomizeOpen(false);
    lastBankedRunRef.current = false;
    lastRunPointsRef.current = 0;
    gameStateRef.current.bestScore = progressRef.current.bestScore;
    startNewRun(gameStateRef.current);
    syncBodyState('playing');
    lastHudKeyRef.current = '';
    pushHudIfChanged();
    canvasRef.current?.focus();
  }, [clearInputs, pushHudIfChanged, syncBodyState]);

  const handleTogglePause = useCallback(() => {
    const s = gameStateRef.current;
    if (s.phase === 'playing' && !s.pendingGameOver) {
      s.phase = 'paused';
      clearInputs();
      syncBodyState('paused');
      pushHudIfChanged();
    } else if (s.phase === 'paused') {
      s.phase = 'playing';
      clearInputs();
      syncBodyState('playing');
      pushHudIfChanged();
      canvasRef.current?.focus();
    }
  }, [clearInputs, pushHudIfChanged, syncBodyState]);

  const handleQuitToTitle = useCallback(() => {
    clearInputs();
    const s = gameStateRef.current;
    const fresh = createGameState(progressRef.current.bestScore, s.reducedMotion);
    Object.assign(s, fresh);
    syncBodyState('title');
    lastHudKeyRef.current = '';
    pushHudIfChanged();
  }, [clearInputs, pushHudIfChanged, syncBodyState]);

  const handleToggleMute = useCallback(() => {
    gameAudio.unlock();
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      gameAudio.setMuted(next.muted);
      return next;
    });
  }, []);

  const handleSelectOrUnlock = useCallback((kind: 'outfit' | 'dino', id: string) => {
    gameAudio.unlock();
    setProgress((prev) => {
      const wasUnlocked =
        kind === 'outfit'
          ? prev.unlockedOutfits.includes(id)
          : prev.unlockedDinos.includes(id);
      const next = unlockItem(prev, kind, id);
      if (!next) return prev;
      if (!wasUnlocked) {
        gameAudio.playUnlock();
      } else {
        gameAudio.playUiClick();
      }
      return next;
    });
  }, []);

  const handleTouchJump = useCallback(() => {
    gameAudio.unlock();
    const s = gameStateRef.current;
    if (s.phase !== 'playing') return;
    inputRef.current.jumpJustPressed = true;
    inputRef.current.jumpHeld = true;
    // Release jumpHeld after a brief tap window so taps feel snappy & consistent
    window.setTimeout(() => {
      inputRef.current.jumpHeld = false;
    }, 170);
  }, []);

  const handleTouchDuckChange = useCallback((held: boolean) => {
    gameAudio.unlock();
    if (held && !inputRef.current.touchDuckHeld) {
      inputRef.current.duckJustPressed = true;
    }
    inputRef.current.touchDuckHeld = held;
    setIsDuckHeldUI(held);
  }, []);

  // Keyboard & window lifecycle listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (key === 'm' && !e.repeat) {
        handleToggleMute();
        return;
      }

      if (customizeOpenRef.current) {
        // CustomizeModal handles Escape itself; avoid starting game behind modal
        return;
      }

      const s = gameStateRef.current;

      if ((key === 'escape' || key === 'p') && !e.repeat) {
        if (s.phase === 'playing' || s.phase === 'paused') {
          e.preventDefault();
          handleTogglePause();
        }
        return;
      }

      if (key === 'r' && !e.repeat) {
        if (s.phase === 'playing' || s.phase === 'paused' || s.phase === 'gameover') {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (s.phase === 'title') {
        if ((code === 'Space' || code === 'Enter' || code === 'ArrowUp') && !e.repeat) {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (s.phase === 'gameover') {
        if ((code === 'Space' || code === 'Enter') && !e.repeat) {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (s.phase !== 'playing') return;

      if (code === 'Space' || code === 'ArrowUp' || key === 'w') {
        e.preventDefault();
        gameAudio.unlock();
        if (!e.repeat) {
          inputRef.current.jumpJustPressed = true;
        }
        inputRef.current.jumpHeld = true;
      } else if (code === 'ArrowDown' || key === 's') {
        e.preventDefault();
        gameAudio.unlock();
        if (!e.repeat && !inputRef.current.duckHeld) {
          inputRef.current.duckJustPressed = true;
        }
        inputRef.current.duckHeld = true;
        setIsDuckHeldUI(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      if (code === 'Space' || code === 'ArrowUp' || key === 'w') {
        inputRef.current.jumpHeld = false;
      } else if (code === 'ArrowDown' || key === 's') {
        inputRef.current.duckHeld = false;
        setIsDuckHeldUI(inputRef.current.touchDuckHeld);
      }
    };

    const onBlurOrHide = () => {
      clearInputs();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, [clearInputs, handleStart, handleToggleMute, handleTogglePause]);

  // Isolated 60fps canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    gameStateRef.current.reducedMotion = Boolean(motionQuery?.matches);
    const onMotionChange = (ev: MediaQueryListEvent) => {
      gameStateRef.current.reducedMotion = ev.matches;
    };
    motionQuery?.addEventListener('change', onMotionChange);

    // Support ?autostart=1 for instant gameplay boot
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      gameStateRef.current.bestScore = progressRef.current.bestScore;
      startNewRun(gameStateRef.current);
      syncBodyState('playing');
      lastHudKeyRef.current = '';
      pushHudIfChanged();
    } else {
      syncBodyState('title');
      pushHudIfChanged();
    }

    let cssW = container.clientWidth || window.innerWidth;
    let cssH = container.clientHeight || window.innerHeight;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      cssW = Math.max(320, rect.width || window.innerWidth);
      cssH = Math.max(240, rect.height || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const s = gameStateRef.current;
      const inp = inputRef.current;

      if (!customizeOpenRef.current) {
        stepGame(s, dt, {
          jumpHeld: inp.jumpHeld,
          duckHeld: inp.duckHeld || inp.touchDuckHeld,
          jumpJustPressed: inp.jumpJustPressed,
          duckJustPressed: inp.duckJustPressed,
        });

        // Consume one-shot edge triggers
        inp.jumpJustPressed = false;
        inp.duckJustPressed = false;

        // Play queued procedural Web Audio FX
        const sounds = drainSoundEvents(s);
        for (const sound of sounds) {
          gameAudio.play(sound);
        }

        // Bank earned points & persist new best once when entering Game Over
        if (s.phase === 'gameover' && !lastBankedRunRef.current) {
          lastBankedRunRef.current = true;
          const earned = Math.max(0, Math.floor(s.score));
          lastRunPointsRef.current = earned;
          syncBodyState('gameover');
          setProgress((prev) => ({
            ...prev,
            bestScore: Math.max(prev.bestScore, earned),
            pointsBank: prev.pointsBank + earned,
          }));
        }

        // Render current frame using active selected outfit & dino skin
        const outfit = getOutfitById(progressRef.current.selectedOutfit);
        const dinoSkin = getDinoSkinById(progressRef.current.selectedDino);
        renderGame(ctx, s, cssW, cssH, outfit, dinoSkin);

        pushHudIfChanged();
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [pushHudIfChanged, syncBodyState]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (hud.phase !== 'playing' || customizeOpen) return;
    // Left click or touch tap jumps
    if (e.button === 0 || e.pointerType === 'touch') {
      handleTouchJump();
    }
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#FFD8A8]">
      {/* Isolated full-viewport game canvas */}
      <div ref={containerRef} className="fixed inset-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          onPointerDown={handleCanvasPointerDown}
          aria-label="Canyon Dash game world. Tap or press Space to jump, hold Down Arrow to duck."
          className="block h-full w-full outline-none touch-none"
        />
      </div>

      {/* Title Screen Overlay */}
      {hud.phase === 'title' && !customizeOpen && (
        <TitleOverlay
          bestScore={progress.bestScore}
          pointsBank={progress.pointsBank}
          muted={progress.muted}
          onStart={handleStart}
          onOpenCustomize={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Gameplay HUD */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <HudOverlay
          hud={hud}
          muted={progress.muted}
          isDuckHeld={isDuckHeldUI}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onRestart={handleStart}
          onTouchJump={handleTouchJump}
          onTouchDuckChange={handleTouchDuckChange}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <PauseModal
          score={hud.score}
          bestScore={hud.bestScore}
          onResume={handleTogglePause}
          onRestart={handleStart}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* Game Over Modal */}
      {hud.phase === 'gameover' && !customizeOpen && (
        <GameOverModal
          hud={hud}
          pointsBank={progress.pointsBank}
          onPlayAgain={handleStart}
          onOpenCustomize={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(true);
          }}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {/* Character Selection & Customization Modal */}
      {customizeOpen && (
        <CustomizeModal
          progress={progress}
          onSelectOrUnlock={handleSelectOrUnlock}
          onClose={() => {
            gameAudio.playUiClick();
            setCustomizeOpen(false);
          }}
          onStartGame={handleStart}
        />
      )}
    </main>
  );
}

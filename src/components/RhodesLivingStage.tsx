import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, Coffee, Compass, Music2, Sparkles } from 'lucide-react';
import {
  DormActionMode,
  ExpressionMood,
  OperatorProfile,
  OperatorSkin,
  SceneryConfig,
  StageCharacterMode,
  StageViewPreset,
  StudyPropMode,
  TimerPhase,
} from '../types';
import { DormLocomotionFrame, SpineActionTrigger, SpineWebGLCanvas } from './SpineWebGLCanvas';
import { StudyChairBack, StudyDeskFront } from './StudyDeskScene';

interface RhodesLivingStageProps {
  operator: OperatorProfile;
  skin: OperatorSkin;
  scenery: SceneryConfig;
  stageMode: StageCharacterMode;
  studyPropMode: StudyPropMode;
  viewPreset: StageViewPreset;
  dormActionMode: DormActionMode;
  live2dTrigger: SpineActionTrigger | null;
  dormTrigger: SpineActionTrigger | null;
  timerPhase: TimerPhase;
  isTimerRunning: boolean;
  isMusicPlaying: boolean;
  expressionMood: ExpressionMood;
  isTalking: boolean;
  zenMode: boolean;
  mascotClicks: number;
  onToggleStudyProp: (mode: StudyPropMode) => void;
  onClickOperator: () => void;
  onClickMascot: () => void;
  onSpineAnimChange?: (animName: string) => void;
}

interface WeatherParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  kind?: 'streak' | 'drop';
}

interface SparkleBurst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const ANIM_LABELS: Record<string, string> = {
  Idle: 'LIVE2D 待机',
  Start: '登场演出',
  Interact: '互动回应',
  Special: '专属演出',
  Relax: '房内站立',
  Sit: '伏案伴学',
  Move: '室内漫步',
  Sleep: '软垫小憩',
};

const DORM_WORLD_W = 2016;

export const RhodesLivingStage: React.FC<RhodesLivingStageProps> = ({
  operator,
  skin,
  scenery,
  stageMode,
  studyPropMode,
  viewPreset,
  dormActionMode,
  live2dTrigger,
  dormTrigger,
  timerPhase,
  isTimerRunning,
  isMusicPlaying,
  expressionMood,
  isTalking,
  zenMode,
  mascotClicks,
  onToggleStudyProp,
  onClickOperator,
  onClickMascot,
  onSpineAnimChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const windowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const charParallaxRef = useRef<HTMLDivElement | null>(null);
  const sparklesRef = useRef<SparkleBurst[]>([]);

  // Direct DOM refs for zero-jank 60fps wide-room panning, dynamic desk depth layering & walking shadow
  const dormWorldRef = useRef<HTMLDivElement | null>(null);
  const dormSpineLayerRef = useRef<HTMLDivElement | null>(null);
  const floorShadowRef = useRef<HTMLDivElement | null>(null);
  const sleepMatRef = useRef<HTMLDivElement | null>(null);

  const manualPanRef = useRef<number | null>(null);
  const curPanXRef = useRef<number>(0);
  const targetPanXRef = useRef<number>(0);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPanRef = useRef(0);

  const [pokeAnim, setPokeAnim] = useState(false);
  const [artLoaded, setArtLoaded] = useState(true);
  const [currentSpineAnim, setCurrentSpineAnim] = useState<string>('Sit');
  const [locoLabel, setLocoLabel] = useState<string>('伏案伴学');
  const [miniChibiTrigger, setMiniChibiTrigger] = useState<SpineActionTrigger | null>(null);
  const [panPreset, setPanPreset] = useState<'auto' | 'left' | 'center' | 'right'>('auto');

  useEffect(() => {
    setArtLoaded(false);
    const t = window.setTimeout(() => setArtLoaded(true), 40);
    return () => clearTimeout(t);
  }, [skin.image]);

  // Smoothly update wide panoramic room camera transform (auto-tracks walking operator OR respects user drag/buttons!)
  useEffect(() => {
    if (stageMode !== 'study') return;
    let raf = 0;

    const tickPan = () => {
      raf = requestAnimationFrame(tickPan);
      const vw = window.innerWidth;
      const scale = viewPreset === 'closeup' ? 1.12 : viewPreset === 'full' ? Math.min(1, vw / 1720) : 1.0;
      const effectiveW = DORM_WORLD_W * scale;
      const maxPan = Math.max(0, (effectiveW - vw) / 2);

      let desired = targetPanXRef.current;
      if (manualPanRef.current !== null) {
        desired = manualPanRef.current * maxPan;
      }
      desired = Math.max(-maxPan, Math.min(maxPan, desired));

      curPanXRef.current += (desired - curPanXRef.current) * 0.08;
      if (dormWorldRef.current) {
        dormWorldRef.current.style.transform = `translate3d(${curPanXRef.current.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
      }
    };
    tickPan();
    return () => cancelAnimationFrame(raf);
  }, [stageMode, viewPreset]);

  // Reset to auto camera follow whenever user triggers walk or switches operator
  useEffect(() => {
    if (dormActionMode === 'Move') {
      manualPanRef.current = null;
      setPanPreset('auto');
    }
  }, [dormActionMode, operator.id]);

  // 60fps Locomotion sync callback from SpineWebGLCanvas (zero React state churn per frame!)
  const lastLocoPhaseRef = useRef<string>('seated');
  const handleLocomotionFrame = useCallback((frame: DormLocomotionFrame) => {
    // 1. Dynamically flip Spine Z-layer cleanly behind desk (3) vs in front of desk (6)
    if (dormSpineLayerRef.current) {
      dormSpineLayerRef.current.style.zIndex = frame.layer === 'in-front-of-desk' ? '6' : '3';
    }

    // 2. Grounded floor contact shadow tracks BOTH X and subtle 2.5D floor depth Y directly beneath boots!
    if (floorShadowRef.current) {
      if (frame.isOnFloor) {
        const s = 1 - frame.bounceNorm * 0.2;
        const opacity = (0.36 - frame.bounceNorm * 0.12).toFixed(2);
        // Clamp shadow Y to floor depth (ignores transient lift during chair step-down/up)
        const shadowOffsetY = Math.max(-28, Math.min(22, -frame.floorOffsetPxY));
        floorShadowRef.current.style.opacity = opacity;
        floorShadowRef.current.style.transform = `translate3d(${frame.charPxX.toFixed(1)}px, ${shadowOffsetY.toFixed(1)}px, 0) translateX(-50%) scale(${s.toFixed(2)}, ${(s * 0.92).toFixed(2)})`;
      } else {
        floorShadowRef.current.style.opacity = '0';
      }
    }

    // 3. Soft Rhodes rest cushion fades in cleanly under her when napping on the floor!
    if (sleepMatRef.current) {
      sleepMatRef.current.style.opacity = frame.isSleepingOnMat ? '1' : '0';
    }

    // 4. Smoothly pan the wide panoramic room to follow her stroll across the room!
    if (manualPanRef.current === null) {
      targetPanXRef.current = -frame.charPxX * 0.44;
    }

    // 5. Update telemetry label only when locomotion phase changes
    if (frame.locoPhase !== lastLocoPhaseRef.current) {
      lastLocoPhaseRef.current = frame.locoPhase;
      const map: Record<DormLocomotionFrame['locoPhase'], string> = {
        seated: '伏案伴学',
        getting_up: '起身离座',
        walking: '漫步观景',
        standing: '房内站立',
        sitting_down: '返回书桌',
        sleeping: '软垫小憩',
      };
      setLocoLabel(map[frame.locoPhase]);
    }
  }, []);

  // Mouse drag to smoothly pan the wide dorm room
  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (stageMode !== 'study') return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'BUTTON' || tag === 'INPUT') return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartPanRef.current = curPanXRef.current;
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || stageMode !== 'study') return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) {
      const vw = window.innerWidth;
      const maxPan = Math.max(1, (DORM_WORLD_W - vw) / 2);
      const nextPan = Math.max(-maxPan, Math.min(maxPan, dragStartPanRef.current + dx));
      manualPanRef.current = nextPan / maxPan;
      setPanPreset('center');
    }
  };

  const handleStagePointerUp = () => {
    isDraggingRef.current = false;
  };

  // 2.5D Damped Mouse Parallax (for Live2D & Skins modes)
  useEffect(() => {
    if (stageMode === 'study') return;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      targetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const tick = () => {
      raf = requestAnimationFrame(tick);
      curX += (targetX - curX) * 0.055;
      curY += (targetY - curY) * 0.055;
      if (bgParallaxRef.current) {
        bgParallaxRef.current.style.transform = `translate3d(${(-curX * 14).toFixed(2)}px, ${(-curY * 9).toFixed(2)}px, 0) scale(1.07)`;
      }
      if (charParallaxRef.current) {
        charParallaxRef.current.style.transform = `translate3d(${(curX * 10).toFixed(2)}px, ${(curY * 5).toFixed(2)}px, 0)`;
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [stageMode]);

  // Window-Clipped OUTSIDE Weather Canvas (strictly confined to the left window panes — NEVER rains or snows indoors!)
  useEffect(() => {
    if (stageMode !== 'study') return;
    const isWindowRain = scenery.id === 'penguin_bar';
    const isWindowSnow = scenery.id === 'kjerag_cabin';
    if (!isWindowRain && !isWindowSnow) return;

    const wCanvas = windowCanvasRef.current;
    if (!wCanvas) return;
    const ctx = wCanvas.getContext('2d');
    if (!ctx) return;

    const width = 520;
    const height = 860;
    wCanvas.width = width;
    wCanvas.height = height;

    const drops: WeatherParticle[] = [];
    if (isWindowRain) {
      // Outside dusk rain streaks + slow window-pane water beads strictly inside the left window glass!
      for (let i = 0; i < 65; i++) {
        drops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: -1.6 - Math.random() * 0.9,
          vy: 11 + Math.random() * 7,
          size: 14 + Math.random() * 18,
          alpha: 0.16 + Math.random() * 0.24,
          phase: Math.random() * Math.PI * 2,
          kind: 'streak',
        });
      }
      for (let i = 0; i < 24; i++) {
        drops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: 0,
          vy: 0.35 + Math.random() * 0.85,
          size: 2.0 + Math.random() * 2.6,
          alpha: 0.22 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
          kind: 'drop',
        });
      }
    } else {
      // Peaceful falling snowflakes strictly outside the left pine timber window!
      for (let i = 0; i < 48; i++) {
        drops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: -0.25 + Math.random() * 0.5,
          vy: 0.65 + Math.random() * 1.15,
          size: 1.8 + Math.random() * 2.8,
          alpha: 0.32 + Math.random() * 0.48,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    let raf = 0;
    let time = 0;
    const renderWindowWeather = () => {
      raf = requestAnimationFrame(renderWindowWeather);
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (const p of drops) {
        if (isWindowRain) {
          if (p.kind === 'streak') {
            p.x += p.vx;
            p.y += p.vy;
            if (p.y > height + 30) {
              p.y = -30;
              p.x = Math.random() * width;
            }
            if (p.x < -20) p.x = width + 10;
            ctx.strokeStyle = `rgba(196, 228, 255, ${p.alpha})`;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx * 1.25, p.y + p.size);
            ctx.stroke();
          } else {
            p.y += p.vy + Math.max(0, Math.sin(time * 0.9 + p.phase)) * 0.35;
            p.x += Math.sin(time * 1.3 + p.phase) * 0.08;
            if (p.y > height + 10) {
              p.y = -10;
              p.x = Math.random() * width;
            }
            ctx.fillStyle = `rgba(218, 240, 255, ${p.alpha * 0.6})`;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.size * 0.65, p.size * 1.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          p.x += p.vx + Math.sin(time * 0.85 + p.phase) * 0.45;
          p.y += p.vy;
          if (p.y > height + 12) {
            p.y = -12;
            p.x = Math.random() * width;
          }
          if (p.x > width + 10) p.x = -10;
          if (p.x < -10) p.x = width + 10;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 1.8);
          grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    renderWindowWeather();

    return () => cancelAnimationFrame(raf);
  }, [stageMode, scenery.id]);

  // High-DPI Indoor Ambient Motes (ONLY soft sunlit dust motes — NEVER rain or snow indoors!) & Click Sparkles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const weather = scenery.weather;
    const particles: WeatherParticle[] = [];

    // Physically natural indoor-only atmosphere: ONLY delicate sunlit dust motes in sunlit/library rooms (zero indoor rain/snow!)
    const moteCount = weather === 'sunbeams' ? 22 : weather === 'dust' ? 16 : 0;
    for (let i = 0; i < moteCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: 0.08 + Math.random() * 0.14,
        vy: -(0.05 + Math.random() * 0.14),
        size: 1.3 + Math.random() * 2.2,
        alpha: 0.10 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
      });
    }

    let raf = 0;
    let time = 0;

    const render = () => {
      raf = requestAnimationFrame(render);
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx + Math.sin(time * 0.45 + p.phase) * 0.15;
        p.y += p.vy;
        if (p.y < -15) p.y = height + 15;
        if (p.x > width + 15) p.x = -15;
        const pulse = 0.55 + 0.45 * Math.sin(time * 1.2 + p.phase);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.0);
        grad.addColorStop(0, `rgba(255, 236, 185, ${p.alpha * pulse})`);
        grad.addColorStop(1, 'rgba(255, 236, 185, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      const bursts = sparklesRef.current;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const s = bursts[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.life += 0.025;
        if (s.life >= s.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        const a = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(Math.PI / 4 + s.life * 1.4);
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size);
        ctx.restore();
      }
    };
    render();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [scenery.weather]);

  const spawnSparkles = (clientX: number, clientY: number, color: string) => {
    for (let i = 0; i < 14; i++) {
      const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
      const spd = 1.6 + Math.random() * 3.0;
      sparklesRef.current.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.8,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        size: 4 + Math.random() * 4.5,
        color,
      });
    }
  };

  const handleCharacterClick = (e: React.MouseEvent) => {
    spawnSparkles(e.clientX, e.clientY, operator.accentColor);
    setPokeAnim(true);
    window.setTimeout(() => setPokeAnim(false), 420);
    onClickOperator();
  };

  const handleMascotOrMiniClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    spawnSparkles(e.clientX, e.clientY, '#fbbf24');
    setMiniChibiTrigger({ name: 'Interact', loop: false, nonce: Date.now() });
    onClickMascot();
  };

  let artScale = skin.portraitScale;
  let artOffsetX = skin.portraitOffsetX;
  let artOffsetY = skin.portraitOffsetY;

  if (viewPreset === 'full') {
    artScale = skin.fullScale;
    artOffsetX = 0;
    artOffsetY = skin.fullOffsetY;
  } else if (viewPreset === 'closeup') {
    artScale = skin.portraitScale * 1.24;
    artOffsetX = skin.portraitOffsetX;
    artOffsetY = skin.portraitOffsetY + 12;
  }

  const isFocusingNow = isTimerRunning && timerPhase === 'focus';
  const isOnBreak = timerPhase !== 'focus';
  const animChinese = stageMode === 'study' ? locoLabel : ANIM_LABELS[currentSpineAnim] || currentSpineAnim;

  const setCameraPanZone = (zone: 'auto' | 'left' | 'center' | 'right') => {
    setPanPreset(zone);
    if (zone === 'auto') manualPanRef.current = null;
    else if (zone === 'left') manualPanRef.current = 1;
    else if (zone === 'center') manualPanRef.current = 0;
    else if (zone === 'right') manualPanRef.current = -1;
  };

  return (
    <div
      className="living-stage-root"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerLeave={handleStagePointerUp}
    >
      {/* ==================== MODE 1: UNIFIED WIDE PANORAMIC DORMITORY WORLD ==================== */}
      {stageMode === 'study' && (
        <div className="dorm-viewport-clip">
          <div ref={dormWorldRef} className="dorm-world-pan">
            {/* Layer 1: Unified Panoramic Straight-On 2D Anime Dormitory Background */}
            <div
              key={scenery.id}
              className="dorm-world-bg"
              style={{
                backgroundImage: `url(${scenery.image})`,
                filter: scenery.bgFilter,
              }}
            />

            {/* Soft coherent sunlight grading locked to room */}
            <div className="dorm-world-grading" style={{ background: scenery.overlayGradient }} />

            {/* Physically Accurate WINDOW-ONLY Outside Rain / Snow (strictly clipped to left glass panes — NEVER indoors!) */}
            {(scenery.id === 'penguin_bar' || scenery.id === 'kjerag_cabin') && (
              <canvas
                ref={windowCanvasRef}
                className={`dorm-window-weather ${
                  scenery.id === 'penguin_bar' ? 'dorm-window-rain' : 'dorm-window-snow'
                }`}
                aria-hidden="true"
              />
            )}

            {/* Cozy breathing brick fireplace glow inside Kjerag cabin */}
            {scenery.id === 'kjerag_cabin' && <div className="dorm-hearth-flicker" aria-hidden="true" />}

            {/* Soft warm angled sunlight shafts streaming inward from sunlit windows */}
            {scenery.weather === 'sunbeams' && <div className="dorm-window-sunbeams" aria-hidden="true" />}

            {/* Layer 2 (z=2): Grounded Study Chair planted physically on the wooden floor */}
            <StudyChairBack accentColor={operator.accentColor} isFocusing={isFocusingNow} />

            {/* Layer 4 (z=4): Grounded Oak Study Desk with Open Turning Book / Live Blueprint */}
            <StudyDeskFront
              operator={operator}
              studyPropMode={studyPropMode}
              isFocusing={isFocusingNow}
              isMusicPlaying={isMusicPlaying}
              mascotClicks={mascotClicks}
              onToggleStudyProp={onToggleStudyProp}
              onClickMascot={handleMascotOrMiniClick}
            />

            {/* Layer 5 (z=5): Cozy Rhodes Floor Cushion that appears under her during Sleep/Break */}
            <div ref={sleepMatRef} className="dorm-sleep-mat" aria-hidden="true">
              <svg viewBox="0 0 180 48" width="176" height="46">
                <ellipse cx="90" cy="30" rx="80" ry="14" fill="rgba(18, 12, 8, 0.28)" />
                <ellipse cx="90" cy="24" rx="74" ry="14" fill="#e2e8f0" stroke="#334155" strokeWidth="2" />
                <ellipse cx="90" cy="22" rx="58" ry="9" fill={operator.accentColor} opacity="0.28" />
              </svg>
            </div>

            {/* Layer 5B (z=5): Dynamic Grounded Floor Shadow under walking/standing boots */}
            <div ref={floorShadowRef} className="dorm-char-floor-shadow" aria-hidden="true" />

            {/* Layer 3 or 6 (DYNAMICALLY FLIPPED!): Official Spine 3.8 Operator!
                z=3 (behind desk) while seated on chair; z=6 (in front of desk) after stepping down onto wooden floor! */}
            <div ref={dormSpineLayerRef} className="dorm-spine-world-wrap">
              <SpineWebGLCanvas
                key={`study-${operator.id}`}
                basePath={operator.dorm.basePath}
                mode="dorm-stage"
                viewPreset={viewPreset}
                timerPhase={timerPhase}
                isTimerRunning={isTimerRunning}
                dormActionMode={dormActionMode}
                actionTrigger={dormTrigger}
                onAnimationChange={(anim) => {
                  setCurrentSpineAnim(anim);
                  onSpineAnimChange?.(anim);
                }}
                onLocomotionFrame={handleLocomotionFrame}
                onClickCharacter={handleCharacterClick}
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== NON-STUDY BACKGROUND (LIVE2D & SKINS MODES) ==================== */}
      {stageMode !== 'study' && (
        <>
          <div ref={bgParallaxRef} className="living-stage-bg-wrap">
            <div
              key={scenery.id}
              className="living-stage-bg-img"
              style={{
                backgroundImage: `url(${scenery.image})`,
                filter: `${scenery.bgFilter} blur(${viewPreset === 'closeup' ? 2.6 : 1.2}px)`,
              }}
            />
          </div>
          <div className="living-stage-overlay" style={{ background: scenery.overlayGradient }} />
          <div className="living-watermark font-mono" aria-hidden="true">
            <span>PRTS // RHODES ISLAND TERMINAL</span>
            <span>{operator.codename}</span>
          </div>
        </>
      )}

      {/* ==================== MODE 2: OFFICIAL LIVE2D DYNAMIC SKELETON ==================== */}
      {stageMode === 'live2d' && (
        <div className="spine-stage-fullscreen">
          <SpineWebGLCanvas
            key={`live2d-${operator.id}`}
            basePath={operator.live2d.basePath}
            mode="live2d"
            centerX={operator.live2d.centerX}
            centerY={operator.live2d.centerY}
            portraitHeight={operator.live2d.portraitHeight}
            fullHeight={operator.live2d.fullHeight}
            fullCenterY={operator.live2d.fullCenterY}
            viewPreset={viewPreset}
            hasStart={operator.live2d.hasStart}
            timerPhase={timerPhase}
            isTimerRunning={isTimerRunning}
            actionTrigger={live2dTrigger}
            onAnimationChange={(anim) => {
              setCurrentSpineAnim(anim);
              onSpineAnimChange?.(anim);
            }}
            onClickCharacter={handleCharacterClick}
          />
        </div>
      )}

      {/* ==================== MODE 3: 21 OFFICIAL SKINS GALLERY ==================== */}
      {stageMode === 'skins' && (
        <div ref={charParallaxRef} className="living-char-parallax">
          <div
            className={`living-char-motion ${isMusicPlaying ? 'is-vibing' : ''} ${pokeAnim ? 'is-poked' : ''} ${
              isTalking ? 'is-talking' : ''
            }`}
            style={{
              opacity: artLoaded ? 1 : 0,
              transform: `translate(${artOffsetX}%, ${artOffsetY}%) scale(${artScale})`,
            }}
          >
            <img
              src={skin.image}
              alt={`${operator.name} - ${skin.name}`}
              className="living-char-img"
              draggable={false}
              onClick={handleCharacterClick}
              title={`点击与 ${operator.name} 互动`}
              style={{
                filter:
                  expressionMood === 'happy' || isTalking
                    ? `drop-shadow(0 24px 48px rgba(0,0,0,0.62)) drop-shadow(0 0 28px ${operator.accentColor}30)`
                    : 'drop-shadow(0 24px 52px rgba(0,0,0,0.68))',
              }}
            />
          </div>
        </div>
      )}

      {/* Weather & Click Sparkle Canvas */}
      <canvas ref={canvasRef} className="living-weather-canvas" />

      {/* Top-Center Arknights PRTS Status Strip + Wide Room Camera Pan Controls */}
      {!zenMode && (
        <div className="ak-top-center-dock">
          <div className="ak-telemetry-strip">
            <span className="ak-strip-accent" style={{ background: isOnBreak ? '#10b981' : operator.accentColor }} />
            <span className="ak-strip-icon" style={{ color: isOnBreak ? '#10b981' : operator.accentColor }}>
              {isOnBreak ? (
                <Coffee size={13} />
              ) : studyPropMode === 'blueprint' ? (
                <Compass size={13} className={isFocusingNow ? 'icon-write-bob' : ''} />
              ) : stageMode === 'study' ? (
                <BookOpen size={13} />
              ) : (
                <Music2 size={13} />
              )}
            </span>
            <span className="ak-strip-text">
              {isFocusingNow
                ? `${operator.name} · ${studyPropMode === 'read' ? '伏案看书研读中' : '伏案绘制工程图纸中'}`
                : isOnBreak
                ? `${operator.name} · 软垫休憩小憩中`
                : `${operator.name} · ${stageMode === 'study' ? scenery.name.split('·')[1]?.trim() || '罗德岛宿舍' : stageMode === 'live2d' ? operator.live2d.title : skin.name}`}
            </span>
            <span className="ak-strip-tag font-mono">{animChinese}</span>
            {isMusicPlaying && (
              <span className="mini-eq" aria-hidden="true">
                <i style={{ background: operator.accentColor }} />
                <i style={{ background: operator.accentColor }} />
                <i style={{ background: operator.accentColor }} />
              </span>
            )}
          </div>

          {stageMode === 'study' && (
            <div className="ak-pan-bar" title="长宿舍视角平移 · 也可直接拖拽背景平移">
              <button
                className={`ak-pan-btn ${panPreset === 'left' ? 'active' : ''}`}
                onClick={() => setCameraPanZone('left')}
              >
                <ChevronLeft size={12} /> 窗边
              </button>
              <button
                className={`ak-pan-btn ${panPreset === 'auto' ? 'active' : ''}`}
                onClick={() => setCameraPanZone('auto')}
              >
                镜头跟随
              </button>
              <button
                className={`ak-pan-btn ${panPreset === 'center' ? 'active' : ''}`}
                onClick={() => setCameraPanZone('center')}
              >
                书桌
              </button>
              <button
                className={`ak-pan-btn ${panPreset === 'right' ? 'active' : ''}`}
                onClick={() => setCameraPanZone('right')}
              >
                休息区 <ChevronRight size={12} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Live Mini Dorm Companion in Live2D & Skins modes */}
      {!zenMode && stageMode !== 'study' && (
        <div
          className="mini-chibi-dock ak-dark-slab"
          style={{ borderColor: mascotClicks >= 5 ? operator.accentColor : undefined }}
          title={`点击互动基建小人 · 连点 5 次触发彩蛋 (${mascotClicks}/5)`}
        >
          <div className="mini-chibi-canvas-wrap">
            <SpineWebGLCanvas
              key={`mini-${operator.id}`}
              basePath={operator.dorm.basePath}
              mode="dorm-mini"
              timerPhase={timerPhase}
              isTimerRunning={isTimerRunning}
              dormActionMode="auto"
              actionTrigger={miniChibiTrigger}
              onClickCharacter={handleMascotOrMiniClick}
            />
          </div>
          <div className="mini-chibi-footer" onClick={handleMascotOrMiniClick}>
            <Sparkles size={11} color={operator.accentColor} />
            <span>{isFocusingNow ? '陪读坐姿' : isOnBreak ? '打盹休息' : '点我互动'}</span>
            <span className="font-mono" style={{ color: '#94a3b8', marginLeft: 'auto', fontSize: 9.5 }}>
              {mascotClicks >= 5 ? '✦' : `${mascotClicks}/5`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

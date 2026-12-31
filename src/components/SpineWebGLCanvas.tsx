import React, { useEffect, useRef, useState } from 'react';
import { DormActionMode, StageViewPreset, TimerPhase } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    spine: any;
  }
}

export interface SpineActionTrigger {
  name: string;
  loop: boolean;
  nonce: number;
}

export interface DormLocomotionFrame {
  /** Horizontal offset from room center in room-world pixels (2016x1134 coordinate frame) */
  charPxX: number;
  /** Vertical floor-depth offset relative to default front walk floor (in room-world px, + = deeper/up, - = closer/down) */
  floorOffsetPxY: number;
  /** Layer depth relative to the grounded center study desk */
  layer: 'behind-desk' | 'in-front-of-desk';
  /** True when standing/walking/sleeping on the front wooden floor (shows grounded floor shadow) */
  isOnFloor: boolean;
  /** True while lying/napping on the Rhodes floor rest mat */
  isSleepingOnMat: boolean;
  /** Subtle shadow scale factor (0 when grounded, slight lift only during chair step-down/up) */
  bounceNorm: number;
  /** Current locomotion phase label for PRTS telemetry */
  locoPhase: 'seated' | 'getting_up' | 'walking' | 'standing' | 'sitting_down' | 'sleeping';
}

interface SpineWebGLCanvasProps {
  /** Base folder containing model.skel, model.atlas, texture.png */
  basePath: string;
  mode: 'live2d' | 'dorm-stage' | 'dorm-mini';
  /** Live2D camera framing parameters */
  centerX?: number;
  centerY?: number;
  portraitHeight?: number;
  fullHeight?: number;
  fullCenterY?: number;
  viewPreset?: StageViewPreset;
  /** Play Start -> Idle on mount for Live2D if supported */
  hasStart?: boolean;
  /** Pomodoro state for automatic multi-action choreography */
  timerPhase: TimerPhase;
  isTimerRunning: boolean;
  /** Manual Dorm action override ('auto' = smart Pomodoro & patrol behavior) */
  dormActionMode?: DormActionMode;
  /** One-shot or explicit animation trigger (e.g. clicking Interact or Special) */
  actionTrigger?: SpineActionTrigger | null;
  className?: string;
  style?: React.CSSProperties;
  onAnimationChange?: (animName: string) => void;
  onLocomotionFrame?: (frame: DormLocomotionFrame) => void;
  onClickCharacter?: (e: React.MouseEvent<HTMLCanvasElement>) => void;
}

/**
 * Exact calibration for our 2016×1134 panoramic room world:
 * - Spine ortho height = 1980 units across 1134px => 1 Spine unit = 0.572727px, 1px = 1.74603 Spine units.
 * - Camera center Y = 501 => bottom of room (0px) is Y = -489; chair seat cushion (bottom: 280px) is Y = 0!
 * - Front walking wooden floor (bottom: 168px) is Y = -195 Spine units (112px lower than chair seat!).
 * - Center study desk width = 440px (±220px = ±384 Spine units); clearing desk side at X = +445 (+255px).
 */
const DORM_WORLD_SPINE_H = 1980;
const DORM_WORLD_CAM_Y = 501;
const SPINE_TO_WORLD_PX = 1134 / DORM_WORLD_SPINE_H; // 0.572727 px per Spine unit

const CHAIR_SEAT_X = 0;
const CHAIR_SEAT_Y = 160; // Frames all 6 operators' full face, chin & hands cleanly above the luxury tome & blueprint!
const CHAIR_SCOOT_Y = 115; // Mid-height while scooting sideways off chair cushion before stepping down
const DESK_EXIT_X = 480; // +275px right of center (safely clears 490px luxury desk half-width!)
const DESK_SIDE_FLOOR_X = 530; // +304px standing comfortably beside the luxury desk on front floor
const SLEEP_MAT_X = 595; // +340px cozy floor rest mat right beside the desk
const WALK_FLOOR_Y = -195; // boots firmly grounded at bottom: 168px on the front wooden floor!
const ROOM_MIN_X = -1260; // -722px left sunlit balcony / fireplace zone
const ROOM_MAX_X = 1260; // +722px right sofa / espresso bar / tall bookcase zone

type LocoState =
  | 'seated'
  | 'getting_up_scoot'
  | 'getting_up_hop'
  | 'floor_walk'
  | 'floor_stand'
  | 'floor_sleep'
  | 'sit_walk_back'
  | 'sit_hop_up'
  | 'sit_scoot_in';

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export const SpineWebGLCanvas: React.FC<SpineWebGLCanvasProps> = ({
  basePath,
  mode,
  centerX = 0,
  centerY = 850,
  portraitHeight = 1400,
  fullHeight = 1900,
  fullCenterY = 800,
  viewPreset = 'portrait',
  hasStart = false,
  timerPhase,
  isTimerRunning,
  dormActionMode = 'auto',
  actionTrigger,
  className,
  style,
  onAnimationChange,
  onLocomotionFrame,
  onClickCharacter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const propsRef = useRef({
    centerX,
    centerY,
    portraitHeight,
    fullHeight,
    fullCenterY,
    viewPreset,
    timerPhase,
    isTimerRunning,
    dormActionMode,
    onAnimationChange,
    onLocomotionFrame,
  });
  propsRef.current = {
    centerX,
    centerY,
    portraitHeight,
    fullHeight,
    fullCenterY,
    viewPreset,
    timerPhase,
    isTimerRunning,
    dormActionMode,
    onAnimationChange,
    onLocomotionFrame,
  };

  const playAnimRef = useRef<((name: string, loop: boolean, returnTo?: string) => void) | null>(null);

  useEffect(() => {
    if (!actionTrigger || !playAnimRef.current) return;
    const fallbackLoop = mode === 'live2d' ? 'Idle' : isTimerRunning && timerPhase === 'focus' ? 'Sit' : 'Relax';
    playAnimRef.current(actionTrigger.name, actionTrigger.loop, fallbackLoop);
  }, [actionTrigger, mode, isTimerRunning, timerPhase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const spine = window.spine;
    if (!spine || !spine.webgl) {
      setErrorMsg('Spine 3.8 WebGL 引擎未加载');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    setLoading(true);
    setErrorMsg(null);

    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      preserveDrawingBuffer: false,
    }) as WebGLRenderingContext | null;

    if (!gl) {
      setErrorMsg('当前浏览器不支持 WebGL');
      return;
    }

    const shader = spine.webgl.Shader.newTwoColoredTextured(gl);
    const batcher = new spine.webgl.PolygonBatcher(gl);
    const mvp = new spine.webgl.Matrix4();
    const skeletonRenderer = new spine.webgl.SkeletonRenderer(gl);
    // All official Ark-Models textures are verified Premultiplied Alpha
    skeletonRenderer.premultipliedAlpha = true;

    const assetManager = new spine.webgl.AssetManager(gl, `${basePath}/`);
    assetManager.loadBinary('model.skel');
    assetManager.loadTextureAtlas('model.atlas');

    let skeleton: any = null;
    let state: any = null;
    let availableAnims = new Set<string>();
    let currentAnim = '';

    // Smooth camera state & mouse parallax (Live2D only)
    let mouseX = 0;
    let mouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let smoothViewH = mode === 'live2d' ? propsRef.current.portraitHeight : DORM_WORLD_SPINE_H;
    let smoothCamX = mode === 'live2d' ? propsRef.current.centerX : 0;
    let smoothCamY = mode === 'live2d' ? propsRef.current.centerY : DORM_WORLD_CAM_Y;

    // ==================== AUTHENTIC ARKNIGHTS BASE DORMITORY LOCOMOTION ====================
    let locoState: LocoState = 'seated';
    let posX = CHAIR_SEAT_X;
    let posY = CHAIR_SEAT_Y;
    let facing = 1; // 1 = right, -1 = left
    let transT = 0;
    let curSpeed = 0; // smooth ease-in / ease-out walking velocity (zero jerky starts/stops!)
    let walkTargetX = -680;
    let walkTargetY = WALK_FLOOR_Y;
    let walkPauseTimer = 0;
    let dormOneShotLock = 0;
    let lastReportedLayer: 'behind-desk' | 'in-front-of-desk' = 'behind-desk';

    // Authentic Arknights Dormitory 2.5D floor waypoints (calm strolling across wooden floorboards with gentle depth!)
    const walkWaypoints: [number, number][] = [
      [-1120, -184], // sunlit balcony / fireplace window
      [-740, -214],  // in front of bookcase
      [-360, -222],  // front-left open floorboards
      [510, -198],   // beside study desk
      [860, -218],   // mid-right rug / lounge path
      [1140, -186],  // right sofa / espresso bar
    ];
    let waypointCursor = 0;

    const pickNextWaypoint = (currentX: number): [number, number] => {
      const candidates = walkWaypoints.filter(([wx]) => Math.abs(wx - currentX) > 420);
      waypointCursor = (waypointCursor + 1 + Math.floor(Math.random() * 2)) % candidates.length;
      return candidates[waypointCursor] ?? (currentX > 0 ? [-820, -206] : [820, -206]);
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const setAnimSafe = (name: string, loop: boolean, returnTo?: string) => {
      if (!state || !availableAnims.size) return;
      const resolved = availableAnims.has(name)
        ? name
        : availableAnims.has('Idle')
        ? 'Idle'
        : availableAnims.has('Relax')
        ? 'Relax'
        : Array.from(availableAnims)[0];

      if (!resolved) return;
      if (loop && currentAnim === resolved) return;

      const entry = state.setAnimation(0, resolved, loop);
      currentAnim = resolved;
      propsRef.current.onAnimationChange?.(resolved);

      if (!loop && returnTo && availableAnims.has(returnTo)) {
        const dur = entry?.animation?.duration || 1.9;
        dormOneShotLock = dur + 0.12;
        state.addAnimation(0, returnTo, true, 0);
      }
    };

    playAnimRef.current = (name: string, loop: boolean, returnTo?: string) => {
      // If clicking Interact/Special while on floor, return to Relax/Move cleanly instead of snapping to Sit!
      const safeReturn =
        mode === 'live2d'
          ? 'Idle'
          : locoState === 'seated'
          ? 'Sit'
          : locoState === 'floor_sleep'
          ? 'Sleep'
          : returnTo || 'Relax';
      setAnimSafe(name, loop, safeReturn);
    };

    let lastTime = performance.now() / 1000;

    const initSkeleton = () => {
      try {
        const atlas = assetManager.get('model.atlas');
        const atlasLoader = new spine.AtlasAttachmentLoader(atlas);
        const skeletonBinary = new spine.SkeletonBinary(atlasLoader);
        const skeletonData = skeletonBinary.readSkeletonData(assetManager.get('model.skel'));

        skeleton = new spine.Skeleton(skeletonData);
        skeleton.setToSetupPose();
        skeleton.updateWorldTransform();

        availableAnims = new Set(skeletonData.animations.map((a: any) => a.name));

        const stateData = new spine.AnimationStateData(skeletonData);
        stateData.defaultMix = mode === 'live2d' ? 0.35 : 0.18;
        state = new spine.AnimationState(stateData);

        state.addListener({
          start: (entry: any) => {
            if (entry?.animation?.name) {
              currentAnim = entry.animation.name;
              propsRef.current.onAnimationChange?.(currentAnim);
            }
          },
        });

        if (mode === 'live2d') {
          if (hasStart && availableAnims.has('Start')) {
            setAnimSafe('Start', false, 'Idle');
          } else {
            setAnimSafe('Idle', true);
          }
        } else if (mode === 'dorm-stage') {
          // Initialize cleanly at the chair seated pose
          locoState = 'seated';
          posX = CHAIR_SEAT_X;
          posY = CHAIR_SEAT_Y;
          facing = 1;
          setAnimSafe('Sit', true);
        } else {
          setAnimSafe(propsRef.current.isTimerRunning && propsRef.current.timerPhase === 'focus' ? 'Sit' : 'Relax', true);
        }

        setLoading(false);
      } catch (err) {
        console.error('Spine 3.8 init failed:', err);
        setErrorMsg('Spine 骨骼解析失败');
        setLoading(false);
      }
    };

    /** Resolve what high-level posture the operator should transition toward */
    const resolveDesiredGoal = (p: typeof propsRef.current): 'seat' | 'walk' | 'stand' | 'sleep' | 'special' => {
      if (p.dormActionMode === 'Sit') return 'seat';
      if (p.dormActionMode === 'Move') return 'walk';
      if (p.dormActionMode === 'Relax') return 'stand';
      if (p.dormActionMode === 'Sleep') return 'sleep';
      if (p.dormActionMode === 'Special') return 'special';
      // Smart 'auto' mode driven by Pomodoro timer:
      if (p.timerPhase !== 'focus') return 'sleep';
      return 'seat';
    };

    const renderFrame = () => {
      if (cancelled) return;
      rafId = requestAnimationFrame(renderFrame);

      if (!skeleton) {
        if (assetManager.isLoadingComplete()) {
          if (assetManager.hasErrors()) {
            console.error('Spine asset errors:', assetManager.getErrors());
            setErrorMsg('Spine 贴图加载失败');
            setLoading(false);
            return;
          }
          initSkeleton();
        }
        return;
      }

      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;

      const p = propsRef.current;
      smoothMouseX += (mouseX - smoothMouseX) * 0.06;
      smoothMouseY += (mouseY - smoothMouseY) * 0.06;

      // HiDPI canvas sizing
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displayW = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const displayH = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }
      const aspect = displayW / Math.max(1, displayH);

      if (dormOneShotLock > 0) {
        dormOneShotLock = Math.max(0, dormOneShotLock - dt);
      }

      // ==================== AUTHENTIC ARKNIGHTS BASE CHAIR ↔ FLOOR LOCOMOTION ====================
      if (mode === 'dorm-stage') {
        const goal = resolveDesiredGoal(p);
        let bounceNorm = 0;
        let layer: 'behind-desk' | 'in-front-of-desk' = 'behind-desk';
        let isOnFloor = false;
        let isSleepingOnMat = false;
        let locoPhase: DormLocomotionFrame['locoPhase'] = 'seated';

        const wantsFloor = goal === 'walk' || goal === 'stand' || goal === 'sleep' || goal === 'special';
        const wantsSeat = goal === 'seat';

        // Calm, natural Arknights Base Dormitory stroll speed (~142 Spine units/s = ~81px/s, zero moonwalk, zero hopping!)
        const BASE_STROLL_SPEED = 142;

        if (dormOneShotLock <= 0) {
          switch (locoState) {
            case 'seated': {
              posX = CHAIR_SEAT_X;
              posY = CHAIR_SEAT_Y;
              facing = 1;
              curSpeed = 0;
              layer = 'behind-desk';
              locoPhase = 'seated';
              setAnimSafe('Sit', true);

              if (wantsFloor) {
                // ALWAYS step sideways off the chair FIRST — NEVER stand up on top of the chair!
                locoState = 'getting_up_scoot';
                transT = 0;
                facing = 1;
                setAnimSafe('Move', true);
              }
              break;
            }

            case 'getting_up_scoot': {
              // Phase 1: Calmly scoot sideways out from behind desk/chair (smooth grounded slide, zero pogo hop)
              transT += dt / 0.42;
              const s = smoothstep(transT);
              posX = CHAIR_SEAT_X + (DESK_EXIT_X - CHAIR_SEAT_X) * s;
              posY = CHAIR_SEAT_Y + (CHAIR_SCOOT_Y - CHAIR_SEAT_Y) * s;
              facing = 1;
              layer = 'behind-desk';
              locoPhase = 'getting_up';
              setAnimSafe('Move', true);

              if (transT >= 1) {
                locoState = 'getting_up_hop';
                transT = 0;
              }
              break;
            }

            case 'getting_up_hop': {
              // Phase 2: Clear of desk! Switch IN FRONT OF DESK and step gracefully DOWN onto the wooden floor!
              transT += dt / 0.50;
              const t = Math.min(1, transT);
              const s = smoothstep(t);
              posX = DESK_EXIT_X + (DESK_SIDE_FLOOR_X - DESK_EXIT_X) * s;
              const linearDrop = CHAIR_SCOOT_Y + (WALK_FLOOR_Y - CHAIR_SCOOT_Y) * s;
              // Gentle, natural step-down curve (12 units = ~7px subtle step, NOT a bouncy cartoon jump!)
              posY = linearDrop + Math.sin(t * Math.PI) * 12;
              facing = 1;
              layer = 'in-front-of-desk';
              isOnFloor = true;
              bounceNorm = Math.sin(t * Math.PI) * 0.45;
              locoPhase = 'getting_up';
              setAnimSafe('Move', true);

              if (transT >= 1) {
                posX = DESK_SIDE_FLOOR_X;
                posY = WALK_FLOOR_Y;
                curSpeed = 35;
                if (goal === 'walk') {
                  locoState = 'floor_walk';
                  const [nx, ny] = pickNextWaypoint(posX);
                  walkTargetX = nx;
                  walkTargetY = ny;
                  walkPauseTimer = 0;
                } else if (goal === 'sleep') {
                  locoState = 'floor_sleep';
                } else {
                  locoState = 'floor_stand';
                }
              }
              break;
            }

            case 'floor_walk': {
              layer = 'in-front-of-desk';
              isOnFloor = true;
              locoPhase = 'walking';

              if (wantsSeat) {
                locoState = 'sit_walk_back';
                break;
              }
              if (goal === 'stand' || goal === 'special') {
                locoState = 'floor_stand';
                break;
              }
              if (goal === 'sleep') {
                locoState = 'floor_sleep';
                break;
              }

              if (walkPauseTimer > 0) {
                // Peaceful Arknights Dormitory sightseeing pause in Relax before strolling again
                walkPauseTimer -= dt;
                curSpeed = 0;
                setAnimSafe('Relax', true);
                if (walkPauseTimer <= 0) {
                  const [nx, ny] = pickNextWaypoint(posX);
                  walkTargetX = nx;
                  walkTargetY = ny;
                }
              } else {
                const dx = walkTargetX - posX;
                const dy = walkTargetY - posY;
                const dist = Math.hypot(dx, dy);

                if (dist <= 8) {
                  posX = walkTargetX;
                  posY = walkTargetY;
                  curSpeed = 0;
                  walkPauseTimer = 3.0 + Math.random() * 2.0;
                  setAnimSafe('Relax', true);
                } else {
                  // Smooth Arknights Dormitory ease-in / ease-out glide along the wooden floor — ZERO pogo bouncing!
                  const desiredSpeed = dist < 75 ? Math.max(42, (dist / 75) * BASE_STROLL_SPEED) : BASE_STROLL_SPEED;
                  curSpeed += (desiredSpeed - curSpeed) * Math.min(1, dt * 6.5);
                  const step = Math.min(dist, curSpeed * dt);
                  if (Math.abs(dx) > 2) facing = dx > 0 ? 1 : -1;
                  posX = Math.max(ROOM_MIN_X, Math.min(ROOM_MAX_X, posX + (dx / dist) * step));
                  posY = Math.max(-232, Math.min(-178, posY + (dy / dist) * step));
                  setAnimSafe('Move', true);
                }
              }
              break;
            }

            case 'floor_stand': {
              layer = 'in-front-of-desk';
              isOnFloor = true;
              curSpeed = 0;
              locoPhase = 'standing';

              if (wantsSeat) {
                locoState = 'sit_walk_back';
                break;
              }
              if (goal === 'walk') {
                locoState = 'floor_walk';
                const [nx, ny] = pickNextWaypoint(posX);
                walkTargetX = nx;
                walkTargetY = ny;
                walkPauseTimer = 0;
                break;
              }
              if (goal === 'sleep') {
                locoState = 'floor_sleep';
                break;
              }

              if (goal === 'special' && availableAnims.has('Special')) {
                setAnimSafe('Special', true);
              } else {
                setAnimSafe('Relax', true);
              }
              break;
            }

            case 'floor_sleep': {
              layer = 'in-front-of-desk';
              isOnFloor = true;

              if (wantsSeat) {
                locoState = 'sit_walk_back';
                break;
              }
              if (goal === 'walk') {
                locoState = 'floor_walk';
                const [nx, ny] = pickNextWaypoint(posX);
                walkTargetX = nx;
                walkTargetY = ny;
                walkPauseTimer = 0;
                break;
              }
              if (goal === 'stand' || goal === 'special') {
                locoState = 'floor_stand';
                break;
              }

              // Calmly walk over to the Rhodes Floor Rest Mat right beside the desk before lying down!
              const dx = SLEEP_MAT_X - posX;
              const dy = WALK_FLOOR_Y - posY;
              const distToMat = Math.hypot(dx, dy);
              if (distToMat > 10) {
                const desiredSpeed = distToMat < 70 ? Math.max(45, (distToMat / 70) * 165) : 165;
                curSpeed += (desiredSpeed - curSpeed) * Math.min(1, dt * 6.5);
                const step = Math.min(distToMat, curSpeed * dt);
                if (Math.abs(dx) > 2) facing = dx > 0 ? 1 : -1;
                posX += (dx / distToMat) * step;
                posY += (dy / distToMat) * step;
                locoPhase = 'walking';
                setAnimSafe('Move', true);
              } else {
                posX = SLEEP_MAT_X;
                posY = WALK_FLOOR_Y;
                curSpeed = 0;
                facing = -1;
                isSleepingOnMat = true;
                locoPhase = 'sleeping';
                setAnimSafe('Sleep', true);
              }
              break;
            }

            case 'sit_walk_back': {
              // Phase 1 of returning to desk: calmly walk along floor back to chair side entrance (zero pogo hop!)
              layer = 'in-front-of-desk';
              isOnFloor = true;
              locoPhase = 'sitting_down';

              if (wantsFloor) {
                locoState = goal === 'walk' ? 'floor_walk' : goal === 'sleep' ? 'floor_sleep' : 'floor_stand';
                break;
              }

              const dx = DESK_SIDE_FLOOR_X - posX;
              const dy = WALK_FLOOR_Y - posY;
              const dist = Math.hypot(dx, dy);
              if (dist <= 10) {
                posX = DESK_SIDE_FLOOR_X;
                posY = WALK_FLOOR_Y;
                curSpeed = 0;
                locoState = 'sit_hop_up';
                transT = 0;
                facing = -1;
              } else {
                const desiredSpeed = dist < 80 ? Math.max(55, (dist / 80) * 195) : 195;
                curSpeed += (desiredSpeed - curSpeed) * Math.min(1, dt * 7);
                const step = Math.min(dist, curSpeed * dt);
                if (Math.abs(dx) > 2) facing = dx > 0 ? 1 : -1;
                posX += (dx / dist) * step;
                posY += (dy / dist) * step;
                setAnimSafe('Move', true);
              }
              break;
            }

            case 'sit_hop_up': {
              // Phase 2: Step smoothly UP from wooden floor back to chair-side height
              transT += dt / 0.46;
              const t = Math.min(1, transT);
              const s = smoothstep(t);
              posX = DESK_SIDE_FLOOR_X + (DESK_EXIT_X - DESK_SIDE_FLOOR_X) * s;
              posY = WALK_FLOOR_Y + (CHAIR_SCOOT_Y - WALK_FLOOR_Y) * s + Math.sin(t * Math.PI) * 14;
              facing = -1;
              layer = t > 0.65 ? 'behind-desk' : 'in-front-of-desk';
              isOnFloor = t <= 0.65;
              bounceNorm = Math.sin(t * Math.PI) * 0.45;
              locoPhase = 'sitting_down';
              setAnimSafe('Move', true);

              if (transT >= 1) {
                locoState = 'sit_scoot_in';
                transT = 0;
              }
              break;
            }

            case 'sit_scoot_in': {
              // Phase 3: Scoot smoothly behind desk onto chair seat cushion and settle into Sit!
              transT += dt / 0.40;
              const s = smoothstep(transT);
              posX = DESK_EXIT_X + (CHAIR_SEAT_X - DESK_EXIT_X) * s;
              posY = CHAIR_SCOOT_Y + (CHAIR_SEAT_Y - CHAIR_SCOOT_Y) * s;
              facing = -1;
              layer = 'behind-desk';
              locoPhase = 'sitting_down';
              setAnimSafe('Move', true);

              if (transT >= 1) {
                posX = CHAIR_SEAT_X;
                posY = CHAIR_SEAT_Y;
                facing = 1;
                locoState = 'seated';
                setAnimSafe('Sit', true);
              }
              break;
            }
          }
        } else {
          // Keep current layer & floor state locked cleanly during one-shot Interact animation
          layer =
            locoState === 'seated' || locoState === 'getting_up_scoot' || locoState === 'sit_scoot_in'
              ? 'behind-desk'
              : 'in-front-of-desk';
          isOnFloor = layer === 'in-front-of-desk';
          isSleepingOnMat = locoState === 'floor_sleep';
        }

        skeleton.x = posX;
        skeleton.y = posY;
        skeleton.scaleX = facing;
        skeleton.scaleY = 1;

        lastReportedLayer = layer;
        p.onLocomotionFrame?.({
          charPxX: posX * SPINE_TO_WORLD_PX,
          floorOffsetPxY: (posY - WALK_FLOOR_Y) * SPINE_TO_WORLD_PX,
          layer: lastReportedLayer,
          isOnFloor,
          isSleepingOnMat,
          bounceNorm,
          locoPhase,
        });
      } else if (mode === 'dorm-mini' && dormOneShotLock <= 0) {
        const isFocus = p.isTimerRunning && p.timerPhase === 'focus';
        const isBreak = p.timerPhase !== 'focus';
        skeleton.x = 0;
        skeleton.y = isFocus ? 25 : 0;
        skeleton.scaleX = 1;
        skeleton.scaleY = 1;
        setAnimSafe(isBreak ? 'Sleep' : isFocus ? 'Sit' : 'Relax', true);
      }

      // Advance Spine animation state
      state.update(dt);
      state.apply(skeleton);
      skeleton.updateWorldTransform();

      // ==================== CAMERA PROJECTION ====================
      if (mode === 'live2d') {
        let targetViewH = p.portraitHeight;
        let targetCamX = p.centerX;
        let targetCamY = p.centerY;

        if (p.viewPreset === 'full') {
          targetViewH = p.fullHeight;
          targetCamX = p.centerX;
          targetCamY = p.fullCenterY;
        } else if (p.viewPreset === 'closeup') {
          targetViewH = p.portraitHeight * 0.72;
          targetCamX = p.centerX;
          targetCamY = p.centerY + p.portraitHeight * 0.08;
        }
        targetCamX -= smoothMouseX * targetViewH * 0.025;
        targetCamY += smoothMouseY * targetViewH * 0.014;

        smoothViewH += (targetViewH - smoothViewH) * Math.min(1, dt * 6);
        smoothCamX += (targetCamX - smoothCamX) * Math.min(1, dt * 6);
        smoothCamY += (targetCamY - smoothCamY) * Math.min(1, dt * 6);

        const viewW = smoothViewH * aspect;
        mvp.ortho2d(smoothCamX - viewW / 2, smoothCamY - smoothViewH / 2, viewW, smoothViewH);
      } else if (mode === 'dorm-stage') {
        // Locked 1:1 to our 2016×1134 wide panoramic room coordinate space!
        const viewW = DORM_WORLD_SPINE_H * aspect;
        mvp.ortho2d(-viewW / 2, DORM_WORLD_CAM_Y - DORM_WORLD_SPINE_H / 2, viewW, DORM_WORLD_SPINE_H);
      } else {
        const viewH = 540;
        const viewW = viewH * aspect;
        mvp.ortho2d(-viewW / 2, 195 - viewH / 2, viewW, viewH);
      }

      gl.viewport(0, 0, displayW, displayH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      shader.bind();
      shader.setUniformi(spine.webgl.Shader.SAMPLER, 0);
      shader.setUniform4x4f(spine.webgl.Shader.MVP_MATRIX, mvp.values);

      batcher.begin(shader);
      skeletonRenderer.draw(batcher, skeleton);
      batcher.end();
      shader.unbind();
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      playAnimRef.current = null;
      try {
        assetManager.dispose();
        shader.dispose();
        batcher.dispose();
      } catch {
        // ignore cleanup warnings
      }
    };
  }, [basePath, mode, hasStart]);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        onClick={onClickCharacter}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          cursor: onClickCharacter ? 'pointer' : 'default',
        }}
      />
      {loading && (
        <div
          className="font-mono"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 11,
            letterSpacing: '0.12em',
            color: '#94a3b8',
            pointerEvents: 'none',
          }}
        >
          PRTS // LOADING SPINE 3.8...
        </div>
      )}
      {errorMsg && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 12,
            color: '#f43f5e',
            pointerEvents: 'none',
          }}
        >
          {errorMsg}
        </div>
      )}
    </div>
  );
};

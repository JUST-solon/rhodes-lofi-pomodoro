import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PhoneOff,
  Camera,
  Eye,
  EyeOff,
  MessageCircleHeart,
  Droplets,
  Sparkles,
  Trophy,
  Shirt,
  X,
  Clapperboard,
  BookOpenCheck,
  Image as ImageIcon,
  Volume2,
} from 'lucide-react';
import { lofiAudio } from './audio/LofiAudioEngine';
import { AudioSceneryBar } from './components/AudioSceneryBar';
import { EndCallModal } from './components/EndCallModal';
import { LeftDrawerPanels, LeftDrawerTab } from './components/LeftDrawerPanels';
import { PomodoroWidget, RightTerminalTab } from './components/PomodoroWidget';
import { ProductivitySidebar } from './components/ProductivitySidebar';
import { RhodesLivingStage } from './components/RhodesLivingStage';
import { SpineActionTrigger } from './components/SpineWebGLCanvas';
import { StoryVisualNovelModal } from './components/StoryVisualNovelModal';
import { getVoiceAudioUrl, OFFICIAL_VOICES, VoiceLang, VoiceSlot } from './data/officialVoices';
import { getOperatorById, getSkinForOperator, OPERATORS } from './data/operators';
import { ACHIEVEMENTS, DEFAULT_LOFI_TRACKS, getBondLevelFromExp, SCENERIES } from './data/worldData';
import {
  ActiveDialogueBubble,
  AmbientChannelId,
  ChatLogEntry,
  DiaryEntry,
  DormActionMode,
  ExpressionMood,
  FocusDayRecord,
  LofiTrack,
  NoteItem,
  OperatorBondState,
  OperatorId,
  SceneryId,
  StageCharacterMode,
  StageViewPreset,
  StoryChapter,
  StudyPropMode,
  TimerPhase,
  TodoItem,
} from './types';

const STORAGE_KEY = 'rhodes_lofi_pomodoro_v5';

function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultBondStates(): Record<OperatorId, OperatorBondState> {
  return {
    amiya: { exp: 20, level: 1, completedChapters: [], mascotClicks: 0 },
    texas: { exp: 15, level: 1, completedChapters: [], mascotClicks: 0 },
    wisadel: { exp: 15, level: 1, completedChapters: [], mascotClicks: 0 },
    kaltsit: { exp: 15, level: 1, completedChapters: [], mascotClicks: 0 },
    exusiai: { exp: 15, level: 1, completedChapters: [], mascotClicks: 0 },
    muelsyse: { exp: 15, level: 1, completedChapters: [], mascotClicks: 0 },
  };
}

interface PersistedState {
  operatorId: OperatorId;
  selectedSkins: Partial<Record<OperatorId, string>>;
  sceneryId: SceneryId;
  stageMode: StageCharacterMode;
  studyPropMode: StudyPropMode;
  voiceLang: VoiceLang;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  bondStates: Record<OperatorId, OperatorBondState>;
  todos: TodoItem[];
  notes: NoteItem[];
  diaryEntries: Record<string, DiaryEntry>;
  focusHistory: Record<string, FocusDayRecord>;
  unlockedAchievements: string[];
  storyPreviewUnlocked: boolean;
}

function loadState(): Partial<PersistedState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(() => loadState(), []);

  // Core Protagonist, Seated Study Desk Hero Mode, Official JP/CN Voice & Everyday Scenery!
  const [operatorId, setOperatorId] = useState<OperatorId>(
    saved.operatorId && OPERATORS.some((o) => o.id === saved.operatorId) ? saved.operatorId : 'amiya'
  );
  const [stageMode, setStageMode] = useState<StageCharacterMode>(saved.stageMode || 'study');
  const [studyPropMode, setStudyPropMode] = useState<StudyPropMode>(saved.studyPropMode || 'read');
  const [voiceLang, setVoiceLang] = useState<VoiceLang>(saved.voiceLang || 'jp');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);

  const [selectedSkins, setSelectedSkins] = useState<Partial<Record<OperatorId, string>>>(saved.selectedSkins || {});
  const [sceneryId, setSceneryId] = useState<SceneryId>(
    saved.sceneryId && SCENERIES.some((s) => s.id === saved.sceneryId) ? saved.sceneryId : 'cozy_dorm'
  );
  const [viewPreset, setViewPreset] = useState<StageViewPreset>('portrait');
  const [dormActionMode, setDormActionMode] = useState<DormActionMode>('auto');
  const [live2dTrigger, setLive2dTrigger] = useState<SpineActionTrigger | null>(null);
  const [dormTrigger, setDormTrigger] = useState<SpineActionTrigger | null>(null);
  const [activeSpineAnim, setActiveSpineAnim] = useState<string>('Sit');
  const [zenMode, setZenMode] = useState(false);

  // Panels
  const [leftTab, setLeftTab] = useState<LeftDrawerTab>('none');
  const [rightOpen, setRightOpen] = useState(false);
  const [rightTab, setRightTab] = useState<RightTerminalTab>('todo');
  const [opStartBanner, setOpStartBanner] = useState<string | null>(null);

  // Pomodoro State
  const [focusMinutes, setFocusMinutes] = useState(saved.focusMinutes || 25);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(saved.shortBreakMinutes || 5);
  const [longBreakMinutes, setLongBreakMinutes] = useState(saved.longBreakMinutes || 15);
  const [phase, setPhase] = useState<TimerPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState((saved.focusMinutes || 25) * 60);
  const [totalSeconds, setTotalSeconds] = useState((saved.focusMinutes || 25) * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedFocusCycleCount, setCompletedFocusCycleCount] = useState(0);

  // Audio & Ambient
  const [tracks, setTracks] = useState<LofiTrack[]>(DEFAULT_LOFI_TRACKS);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.55);
  const [ambientVolumes, setAmbientVolumes] = useState<Record<AmbientChannelId, number>>({
    rain: 0,
    wind: 0,
    cafe: 0,
    fire: 0,
    keyboard: 0,
    ship: 0,
  });

  // Bond, Story, Logs, Achievements
  const [bondStates, setBondStates] = useState<Record<OperatorId, OperatorBondState>>(
    saved.bondStates ? { ...defaultBondStates(), ...saved.bondStates } : defaultBondStates()
  );
  const [storyPreviewUnlocked, setStoryPreviewUnlocked] = useState(saved.storyPreviewUnlocked ?? false);
  const [activeStoryChapter, setActiveStoryChapter] = useState<StoryChapter | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(saved.unlockedAchievements || []);
  const [toastAchievement, setToastAchievement] = useState<{ title: string; desc: string } | null>(null);

  // Productivity data
  const [todos, setTodos] = useState<TodoItem[]>(
    saved.todos || [
      { id: 't-1', text: '点击右上角启动 25 分钟 PRTS 专注作战', completed: false, priority: 'high', createdAt: Date.now() },
      { id: 't-2', text: '试听官方日语/中文双语配音，切换看书与画图纸模式', completed: false, priority: 'normal', createdAt: Date.now() },
      { id: 't-3', text: '点开左侧故事档案，阅读干员专属视觉小说', completed: false, priority: 'normal', createdAt: Date.now() },
    ]
  );
  const [notes, setNotes] = useState<NoteItem[]>(
    saved.notes || [
      {
        id: 'n-1',
        title: '罗德岛今日工作备忘',
        content: '· 左上角可一键切换「日语 CV / 中文 CV」官方原版配音\n· 书桌中央可随时切换「看书研读」与「绘制图纸」两种专注场景！',
        updatedAt: Date.now(),
      },
    ]
  );
  const [diaryEntries, setDiaryEntries] = useState<Record<string, DiaryEntry>>(saved.diaryEntries || {});
  const [focusHistory, setFocusHistory] = useState<Record<string, FocusDayRecord>>(saved.focusHistory || {});

  const currentOperator = useMemo(() => getOperatorById(operatorId), [operatorId]);
  const currentVoicePack = useMemo(() => OFFICIAL_VOICES[operatorId], [operatorId]);
  const activeSkin = useMemo(
    () => getSkinForOperator(currentOperator, selectedSkins[operatorId]),
    [currentOperator, selectedSkins, operatorId]
  );
  const currentScenery = useMemo(
    () => SCENERIES.find((s) => s.id === sceneryId) || SCENERIES[0],
    [sceneryId]
  );

  const [expressionMood, setExpressionMood] = useState<ExpressionMood>('happy');
  const [isTalking, setIsTalking] = useState(false);
  const [dialogueBubble, setDialogueBubble] = useState<ActiveDialogueBubble | null>(() => {
    const initId = saved.operatorId && OPERATORS.some((o) => o.id === saved.operatorId) ? saved.operatorId : 'amiya';
    const initOp = getOperatorById(initId);
    const officialGreet = OFFICIAL_VOICES[initId].lines.CN_001;
    return {
      id: 'welcome',
      speaker: initOp.name,
      text: officialGreet?.text || initOp.welcomeGreeting,
      voiceTag: officialGreet?.title || '任命助理',
      voiceSlot: 'CN_001',
      mood: 'happy',
    };
  });
  const [chatLogs, setChatLogs] = useState<ChatLogEntry[]>(() => {
    const initId = saved.operatorId && OPERATORS.some((o) => o.id === saved.operatorId) ? saved.operatorId : 'amiya';
    const initOp = getOperatorById(initId);
    const officialGreet = OFFICIAL_VOICES[initId].lines.CN_001;
    return [
      {
        id: 'log-init',
        timestamp: Date.now(),
        operatorId: initOp.id,
        speaker: initOp.name,
        text: officialGreet?.text || initOp.welcomeGreeting,
        tag: 'system',
      },
    ];
  });

  const [endCallFarewell, setEndCallFarewell] = useState<string | null>(null);
  const talkTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Sync dynamic CSS accent color to active operator
  useEffect(() => {
    document.documentElement.style.setProperty('--accent', currentOperator.accentColor);
    document.documentElement.style.setProperty('--accent-soft', `${currentOperator.accentColor}29`);
  }, [currentOperator]);

  // Persist state
  useEffect(() => {
    const payload: PersistedState = {
      operatorId,
      selectedSkins,
      sceneryId,
      stageMode,
      studyPropMode,
      voiceLang,
      focusMinutes,
      shortBreakMinutes,
      longBreakMinutes,
      bondStates,
      todos,
      notes,
      diaryEntries,
      focusHistory,
      unlockedAchievements,
      storyPreviewUnlocked,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [
    operatorId,
    selectedSkins,
    sceneryId,
    stageMode,
    studyPropMode,
    voiceLang,
    focusMinutes,
    shortBreakMinutes,
    longBreakMinutes,
    bondStates,
    todos,
    notes,
    diaryEntries,
    focusHistory,
    unlockedAchievements,
    storyPreviewUnlocked,
  ]);

  const triggerLive2DAnim = useCallback((name: 'Idle' | 'Interact' | 'Special') => {
    setLive2dTrigger({ name, loop: name === 'Idle', nonce: Date.now() });
  }, []);

  const triggerDormOneShot = useCallback((name: string) => {
    setDormTrigger({ name, loop: false, nonce: Date.now() });
  }, []);

  const unlockAchievement = useCallback((id: string) => {
    setUnlockedAchievements((prev) => {
      if (prev.includes(id)) return prev;
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        lofiAudio.playChime('achievement');
        setToastAchievement({ title: def.title, desc: def.description });
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = window.setTimeout(() => setToastAchievement(null), 4200);
      }
      return [...prev, id];
    });
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => unlockAchievement('first_connect'), 900);
    return () => clearTimeout(t);
  }, [unlockAchievement]);

  const speak = useCallback(
    (
      text: string,
      opts?: {
        mood?: ExpressionMood;
        tag?: ChatLogEntry['tag'];
        speakerOverride?: string;
        opIdOverride?: OperatorId;
        voiceTag?: string;
        voiceSlot?: VoiceSlot;
        choices?: ActiveDialogueBubble['choices'];
      }
    ) => {
      const targetOp = opts?.opIdOverride ? getOperatorById(opts.opIdOverride) : currentOperator;
      const speaker = opts?.speakerOverride || targetOp.name;
      const mood = opts?.mood || 'neutral';

      setExpressionMood(mood);
      setIsTalking(true);
      if (talkTimeoutRef.current) clearTimeout(talkTimeoutRef.current);
      talkTimeoutRef.current = window.setTimeout(() => setIsTalking(false), 2600);

      setDialogueBubble({
        id: `b-${Date.now()}-${Math.random()}`,
        speaker,
        text,
        mood,
        voiceTag: opts?.voiceTag,
        voiceSlot: opts?.voiceSlot,
        choices: opts?.choices,
      });

      setChatLogs((prev) => [
        ...prev.slice(-80),
        {
          id: `log-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          operatorId: targetOp.id,
          speaker,
          text,
          tag: opts?.tag || 'chat',
        },
      ]);
    },
    [currentOperator]
  );

  /** Play REAL Official Japanese / Chinese Arknights Voice MP3 + show authentic official subtitle! */
  const playOfficialVoice = useCallback(
    (
      slot: VoiceSlot,
      opts?: {
        opId?: OperatorId;
        lang?: VoiceLang;
        showOfficialSubtitle?: boolean;
        mood?: ExpressionMood;
        tag?: ChatLogEntry['tag'];
        choices?: ActiveDialogueBubble['choices'];
      }
    ) => {
      const oid = opts?.opId || operatorId;
      const lang = opts?.lang || voiceLang;
      const url = getVoiceAudioUrl(oid, lang, slot);
      lofiAudio.playVoice(url, {
        onStart: () => setIsVoicePlaying(true),
        onEnd: () => setIsVoicePlaying(false),
      });

      if (opts?.showOfficialSubtitle !== false) {
        const lineObj = OFFICIAL_VOICES[oid]?.lines?.[slot];
        if (lineObj) {
          speak(lineObj.text, {
            mood: opts?.mood || 'happy',
            tag: opts?.tag || 'chat',
            opIdOverride: oid,
            voiceTag: `${lang === 'jp' ? 'JP' : 'CN'} · ${lineObj.title}`,
            voiceSlot: slot,
            choices: opts?.choices,
          });
        }
      }
    },
    [operatorId, voiceLang, speak]
  );

  const addBondExp = useCallback(
    (amount: number, targetOpId?: OperatorId) => {
      const oid = targetOpId || operatorId;
      setBondStates((prev) => {
        const cur = prev[oid];
        const oldLvl = getBondLevelFromExp(cur.exp).level;
        const nextExp = cur.exp + amount;
        const nextLvl = getBondLevelFromExp(nextExp).level;
        if (nextLvl > oldLvl) {
          const op = getOperatorById(oid);
          const newlyUnlocked = op.chapters.find((c) => c.requiredBondLevel === nextLvl);
          if (newlyUnlocked) {
            setTimeout(() => {
              speak(
                `✦ 与${op.name}的信赖等级提升至 Lv.${nextLvl}！解锁了新的人物故事：《${newlyUnlocked.title}》，可在左侧故事栏观看！`,
                { mood: 'happy', tag: 'story', opIdOverride: oid }
              );
            }, 600);
          }
        }
        return {
          ...prev,
          [oid]: {
            ...cur,
            exp: nextExp,
            level: nextLvl,
          },
        };
      });
    },
    [operatorId, speak]
  );

  const triggerHydrationCheck = useCallback(() => {
    const hp = currentOperator.hydrationPrompt;
    playOfficialVoice('CN_011', { showOfficialSubtitle: false });
    speak(hp.question, {
      mood: 'neutral',
      tag: 'break',
      voiceTag: '补水提醒',
      voiceSlot: 'CN_011',
      choices: hp.choices.map((c) => ({
        label: c.label,
        onSelect: () => {
          unlockAchievement('stay_hydrated');
          addBondExp(15);
          playOfficialVoice('CN_007', { showOfficialSubtitle: false });
          if (stageMode === 'live2d') triggerLive2DAnim('Interact');
          else if (stageMode === 'study') triggerDormOneShot('Interact');
          speak(c.reply, { mood: 'happy', tag: 'chat', voiceSlot: 'CN_007' });
        },
      })),
    });
  }, [currentOperator, playOfficialVoice, speak, unlockAchievement, addBondExp, stageMode, triggerLive2DAnim, triggerDormOneShot]);

  const triggerIdleTopic = useCallback(() => {
    unlockAchievement('break_chat');
    const topics = currentOperator.idleChatTopics;
    const topic = topics[Math.floor(Math.random() * topics.length)];
    playOfficialVoice('CN_002', { showOfficialSubtitle: false });
    speak(`【${topic.topicTitle}】${topic.prompt}`, {
      mood: 'neutral',
      tag: 'chat',
      voiceTag: '日常对话',
      voiceSlot: 'CN_002',
      choices: topic.choices.map((ch) => ({
        label: ch.label,
        onSelect: () => {
          addBondExp(18);
          playOfficialVoice('CN_007', { showOfficialSubtitle: false });
          if (stageMode === 'live2d') triggerLive2DAnim('Interact');
          else if (stageMode === 'study') triggerDormOneShot('Interact');
          speak(ch.reply, { mood: ch.mood, tag: 'chat', voiceSlot: 'CN_007' });
        },
      })),
    });
  }, [currentOperator, playOfficialVoice, speak, unlockAchievement, addBondExp, stageMode, triggerLive2DAnim, triggerDormOneShot]);

  const handlePhaseComplete = useCallback(
    (fromSkip = false) => {
      setIsRunning(false);
      if (phase === 'focus') {
        lofiAudio.playChime('focusDone');
        triggerLive2DAnim('Special');
        const earnedMins = fromSkip
          ? Math.max(1, Math.round((totalSeconds - secondsLeft) / 60) || focusMinutes)
          : focusMinutes;
        const dk = todayDateKey();

        setFocusHistory((prev) => {
          const existing = prev[dk] || { dateKey: dk, minutes: 0, pomodoros: 0 };
          return {
            ...prev,
            [dk]: {
              dateKey: dk,
              minutes: existing.minutes + earnedMins,
              pomodoros: existing.pomodoros + 1,
            },
          };
        });

        addBondExp(40);
        unlockAchievement('first_pomo');

        const nextCycles = completedFocusCycleCount + 1;
        setCompletedFocusCycleCount(nextCycles);
        const nextPhase: TimerPhase = nextCycles % 4 === 0 ? 'longBreak' : 'shortBreak';
        const nextSecs = (nextPhase === 'longBreak' ? longBreakMinutes : shortBreakMinutes) * 60;
        setPhase(nextPhase);
        setSecondsLeft(nextSecs);
        setTotalSeconds(nextSecs);
        setDormActionMode('auto');

        // Play official Victory / Completion voice!
        playOfficialVoice('CN_029', {
          mood: 'happy',
          tag: 'break',
          choices: [
            { label: '听听闲聊话题', onSelect: () => triggerIdleTopic() },
            { label: '喝口水休息一下', onSelect: () => triggerHydrationCheck() },
          ],
        });
      } else {
        lofiAudio.playChime('breakDone');
        setPhase('focus');
        const focusSecs = focusMinutes * 60;
        setSecondsLeft(focusSecs);
        setTotalSeconds(focusSecs);
        playOfficialVoice('CN_042', { showOfficialSubtitle: false });
        speak(`休息结束啦，博士！准备好进入下一轮 ${focusMinutes} 分钟的专注作战了吗？`, {
          mood: 'focus',
          tag: 'focus',
          voiceSlot: 'CN_042',
        });
      }
    },
    [
      phase,
      focusMinutes,
      shortBreakMinutes,
      longBreakMinutes,
      completedFocusCycleCount,
      secondsLeft,
      totalSeconds,
      addBondExp,
      unlockAchievement,
      playOfficialVoice,
      speak,
      triggerIdleTopic,
      triggerHydrationCheck,
      triggerLive2DAnim,
    ]
  );

  // Timer tick
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => handlePhaseComplete(false), 50);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, handlePhaseComplete]);

  // Periodic live focus encouragement + blueprint/book auto alternation
  useEffect(() => {
    if (!isRunning || phase !== 'focus') return;
    const interval = window.setInterval(() => {
      const line = currentOperator.focusLines[Math.floor(Math.random() * currentOperator.focusLines.length)];
      speak(line, { mood: 'focus', tag: 'focus' });
      if (stageMode === 'live2d') {
        triggerLive2DAnim('Special');
      } else if (stageMode === 'study' && currentOperator.dorm.hasSpecial) {
        triggerDormOneShot('Special');
      }
    }, 120_000);
    return () => clearInterval(interval);
  }, [isRunning, phase, currentOperator, speak, stageMode, triggerLive2DAnim, triggerDormOneShot]);

  // Click Character -> REAL OFFICIAL SPINE INTERACT + REAL OFFICIAL JP/CN VOICE (`CN_034` 戳一下)!
  const handleClickOperator = useCallback(() => {
    if (stageMode === 'live2d') {
      triggerLive2DAnim('Interact');
    } else if (stageMode === 'study') {
      triggerDormOneShot('Interact');
    }

    if (isRunning && phase === 'focus') {
      unlockAchievement('poke_during_focus');
      playOfficialVoice('CN_034', {
        mood: operatorId === 'wisadel' ? 'smug' : 'surprised',
        tag: 'focus',
      });
    } else {
      const slots: VoiceSlot[] = ['CN_034', 'CN_002', 'CN_007', 'CN_042'];
      const picked = slots[Math.floor(Math.random() * slots.length)];
      playOfficialVoice(picked, { mood: 'happy', tag: 'chat' });
    }
  }, [stageMode, triggerLive2DAnim, triggerDormOneShot, isRunning, phase, operatorId, unlockAchievement, playOfficialVoice]);

  // Click Desk Mascot / Mini Chibi -> 5-click Easter Egg + Official Voice!
  const handleClickMascot = useCallback(() => {
    lofiAudio.playChime('click');
    setBondStates((prev) => {
      const cur = prev[operatorId];
      const clicks = cur.mascotClicks + 1;
      if (clicks === 5) {
        unlockAchievement('mascot_five');
        playOfficialVoice('CN_034', { showOfficialSubtitle: false });
        speak(currentOperator.mascotEasterEggLine, { mood: 'shy', tag: 'chat', voiceSlot: 'CN_034' });
      } else if (clicks < 5) {
        speak(`（轻轻戳了戳书桌上的${currentOperator.mascotName}…… ${clicks}/5）`, {
          mood: 'happy',
          tag: 'chat',
        });
      } else {
        playOfficialVoice('CN_034', { showOfficialSubtitle: false });
        speak(currentOperator.mascotEasterEggLine, { mood: 'happy', tag: 'chat', voiceSlot: 'CN_034' });
      }
      return {
        ...prev,
        [operatorId]: { ...cur, mascotClicks: clicks },
      };
    });
  }, [operatorId, currentOperator, unlockAchievement, playOfficialVoice, speak]);

  // Switch Protagonist -> plays official Assistant Greeting voice (`CN_001`)!
  const handleSwitchOperator = (nextId: OperatorId) => {
    if (nextId === operatorId) return;
    const nextOp = getOperatorById(nextId);
    setOperatorId(nextId);
    setSceneryId(nextOp.defaultSceneryId);
    // Wis'adel & Kal'tsit love blueprints by default, Amiya/Texas/Exusiai/Muelsyse start with book/blueprint tailored to persona!
    setStudyPropMode(nextId === 'wisadel' || nextId === 'texas' ? 'blueprint' : 'read');
    setDormActionMode('auto');
    unlockAchievement('switch_operator');
    playOfficialVoice('CN_001', { opId: nextId, mood: 'happy', tag: 'system' });
  };

  // Switch Voice Language (JP <-> CN) -> immediately plays official greeting in new language!
  const handleToggleVoiceLang = (nextLang: VoiceLang) => {
    setVoiceLang(nextLang);
    setVoiceMuted(false);
    lofiAudio.setVoiceMuted(false);
    unlockAchievement('switch_operator');
    playOfficialVoice('CN_042', { lang: nextLang, mood: 'happy', tag: 'system' });
  };

  const handleSelectSkin = (opId: OperatorId, skinId: string) => {
    lofiAudio.playChime('click');
    setSelectedSkins((prev) => ({ ...prev, [opId]: skinId }));
    setStageMode('skins');
    unlockAchievement('switch_operator');
    playOfficialVoice('CN_001', { opId, showOfficialSubtitle: false });
    const op = getOperatorById(opId);
    const sk = getSkinForOperator(op, skinId);
    speak(`已切换至官方时装「${sk.name}」（${sk.series}）！可随时切回伴学书桌或 Live2D 动态模式。`, {
      mood: 'happy',
      tag: 'system',
      opIdOverride: opId,
      voiceSlot: 'CN_001',
    });
  };

  const handleSelectScenery = (id: SceneryId) => {
    setSceneryId(id);
    unlockAchievement('change_scenery');
    const sc = SCENERIES.find((s) => s.id === id);
    if (sc) {
      speak(`室内外日常背景已切换为「${sc.name}」，环境光线与氛围已同步更新。`, {
        mood: 'happy',
        tag: 'system',
      });
    }
  };

  // Audio handlers
  const handleToggleMusic = () => {
    const tr = tracks[currentTrackIndex];
    if (isMusicPlaying) {
      lofiAudio.pauseMusic();
      setIsMusicPlaying(false);
    } else {
      if (tr.isCustom && tr.customUrl) {
        lofiAudio.playCustomAudio(tr.customUrl);
      } else {
        lofiAudio.playSynthTrack(tr.synthPresetIndex ?? 0);
      }
      setIsMusicPlaying(true);
    }
  };

  const handleSelectTrack = (idx: number) => {
    setCurrentTrackIndex(idx);
    const tr = tracks[idx];
    if (tr.isCustom && tr.customUrl) {
      lofiAudio.playCustomAudio(tr.customUrl);
    } else {
      lofiAudio.playSynthTrack(tr.synthPresetIndex ?? 0);
    }
    setIsMusicPlaying(true);
  };

  const handleImportCustomAudio = (file: File) => {
    const url = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    const customTrack: LofiTrack = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      artist: '博士本地歌单',
      mood: '自定义音频',
      bpm: 0,
      durationLabel: 'LOCAL',
      isCustom: true,
      customUrl: url,
    };
    setTracks((prev) => {
      const next = [...prev, customTrack];
      setCurrentTrackIndex(next.length - 1);
      return next;
    });
    lofiAudio.playCustomAudio(url);
    setIsMusicPlaying(true);
    unlockAchievement('custom_audio');
    speak(`哦，这是博士喜欢的歌《${cleanTitle}》吗？我戴上耳机和你一起听！`, {
      mood: 'happy',
      tag: 'chat',
    });
  };

  const handleChangeAmbientVolume = (ch: AmbientChannelId, vol: number) => {
    setAmbientVolumes((prev) => ({ ...prev, [ch]: vol }));
    lofiAudio.setAmbientVolume(ch, vol);
  };

  const handleApplySceneryAmbient = () => {
    const rec = currentScenery.recommendedAmbient || {};
    const next: Record<AmbientChannelId, number> = {
      rain: rec.rain || 0,
      wind: rec.wind || 0,
      cafe: rec.cafe || 0,
      fire: rec.fire || 0,
      keyboard: rec.keyboard || 0,
      ship: rec.ship || 0,
    };
    setAmbientVolumes(next);
    (Object.keys(next) as AmbientChannelId[]).forEach((k) => {
      lofiAudio.setAmbientVolume(k, next[k]);
    });
  };

  const opBond = bondStates[operatorId];
  const { level: bondLevel, currentExp, nextExp } = getBondLevelFromExp(opBond.exp);
  const hasUnreadStory = currentOperator.chapters.some(
    (c) => (storyPreviewUnlocked || bondLevel >= c.requiredBondLevel) && !opBond.completedChapters.includes(c.id)
  );
  const todayRecord = focusHistory[todayDateKey()] || { dateKey: todayDateKey(), minutes: 0, pomodoros: 0 };

  const viewPresetLabel =
    viewPreset === 'portrait' ? '标准视角' : viewPreset === 'full' ? '广角全景' : '近景特写';

  const dormButtons: { id: DormActionMode; label: string }[] = [
    { id: 'auto', label: '伏案伴学' },
    { id: 'Move', label: '起身漫步' },
    { id: 'Relax', label: '房内站立' },
    ...(currentOperator.dorm.hasSpecial ? [{ id: 'Special' as DormActionMode, label: '专属动作' }] : []),
    { id: 'Interact', label: '摸头互动' },
    { id: 'Sleep', label: '打盹小憩' },
  ];

  const activeCvName = voiceLang === 'jp' ? currentVoicePack.jpCv : currentVoicePack.cnCv;
  const totalSkinsCount = useMemo(() => OPERATORS.reduce((acc, op) => acc + op.skins.length, 0), []);
  const pendingTodoCount = todos.filter((t) => !t.completed).length;

  const triggerOperationStartBanner = (label: string) => {
    setOpStartBanner(label);
    window.setTimeout(() => setOpStartBanner(null), 1150);
  };

  return (
    <div className="app-shell">
      {/* ==================== MAIN STAGE: WIDE PANORAMIC DORM / LIVE2D / SKINS ==================== */}
      <div className="stage-layer">
        <RhodesLivingStage
          operator={currentOperator}
          skin={activeSkin}
          scenery={currentScenery}
          stageMode={stageMode}
          studyPropMode={studyPropMode}
          viewPreset={viewPreset}
          dormActionMode={dormActionMode}
          live2dTrigger={live2dTrigger}
          dormTrigger={dormTrigger}
          timerPhase={phase}
          isTimerRunning={isRunning}
          isMusicPlaying={isMusicPlaying}
          expressionMood={expressionMood}
          isTalking={isTalking || isVoicePlaying}
          zenMode={zenMode}
          mascotClicks={opBond.mascotClicks}
          onToggleStudyProp={(m) => {
            lofiAudio.playArknightsSfx('tile');
            setStudyPropMode(m);
          }}
          onClickOperator={handleClickOperator}
          onClickMascot={handleClickMascot}
          onSpineAnimChange={setActiveSpineAnim}
        />
      </div>

      {/* ==================== AUTHENTIC ARKNIGHTS OPERATION START BANNER SWEEP ==================== */}
      {opStartBanner && (
        <div className="ak-op-banner" aria-hidden="true">
          <div className="ak-op-banner-bar" style={{ borderColor: currentOperator.accentColor }}>
            <span className="font-mono ak-op-banner-code" style={{ background: currentOperator.accentColor }}>
              PRTS // OPERATION START
            </span>
            <span className="ak-op-banner-text">{opStartBanner}</span>
            <span className="ak-op-banner-stripes" />
          </div>
        </div>
      )}

      {/* ==================== AUTHENTIC ARKNIGHTS MAIN LOBBY HUD ==================== */}
      <div className="hud-layer">
        {/* TOP-LEFT: Clean Compact Arknights Dormitory Action Strip (Operator Profile & Voice Card moved inside 干员档案!) */}
        {!zenMode && (
          <div className="top-left-hud">
            <div className="ak-cmd-bar">
              <div className="ak-cmd-header font-mono">
                {stageMode === 'study' ? 'DORM // 基建动作指令' : stageMode === 'live2d' ? 'LIVE2D // 演出控制' : 'WARDROBE // 时装切换'}
              </div>
              <div className="ak-cmd-grid">
                {stageMode === 'study' &&
                  dormButtons.map((btn) => (
                    <button
                      key={btn.id}
                      className={`ak-cmd-btn ${dormActionMode === btn.id ? 'active' : ''}`}
                      onClick={() => {
                        lofiAudio.playArknightsSfx('tile');
                        if (btn.id === 'Interact') {
                          triggerDormOneShot('Interact');
                          playOfficialVoice('CN_034');
                        } else if (btn.id === 'Sleep') {
                          setDormActionMode('Sleep');
                          playOfficialVoice('CN_011');
                        } else {
                          setDormActionMode(btn.id);
                        }
                      }}
                    >
                      {btn.label}
                    </button>
                  ))}

                {stageMode === 'live2d' && (
                  <>
                    <button
                      className={`ak-cmd-btn ${activeSpineAnim === 'Idle' ? 'active' : ''}`}
                      onClick={() => {
                        lofiAudio.playArknightsSfx('tile');
                        triggerLive2DAnim('Idle');
                      }}
                    >
                      待机 Idle
                    </button>
                    <button
                      className={`ak-cmd-btn ${activeSpineAnim === 'Interact' ? 'active' : ''}`}
                      onClick={() => {
                        lofiAudio.playArknightsSfx('tile');
                        triggerLive2DAnim('Interact');
                        playOfficialVoice('CN_034');
                      }}
                    >
                      ✦ 互动演出
                    </button>
                    <button
                      className={`ak-cmd-btn ${activeSpineAnim === 'Special' ? 'active' : ''}`}
                      onClick={() => {
                        lofiAudio.playArknightsSfx('tile');
                        triggerLive2DAnim('Special');
                        playOfficialVoice('CN_007');
                      }}
                    >
                      ★ 专属动作
                    </button>
                  </>
                )}

                {stageMode === 'skins' &&
                  currentOperator.skins.map((sk) => (
                    <button
                      key={sk.id}
                      className={`ak-cmd-btn ${sk.id === activeSkin.id ? 'active' : ''}`}
                      onClick={() => handleSelectSkin(currentOperator.id, sk.id)}
                      title={`${sk.series} · ${sk.name}`}
                    >
                      {sk.name}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ARKNIGHTS SLIDE-OVER LEFT TERMINAL (Operators / Archive Profile+Stories / Logs / Medals) */}
        {!zenMode && (
          <LeftDrawerPanels
            activeTab={leftTab}
            onSelectTab={(nextTab) => {
              lofiAudio.playArknightsSfx(nextTab === 'none' ? 'back' : 'tile');
              setLeftTab(nextTab);
            }}
            currentOperator={currentOperator}
            selectedSkins={selectedSkins}
            onSelectSkin={handleSelectSkin}
            bondStates={bondStates}
            onSwitchOperator={handleSwitchOperator}
            storyPreviewUnlocked={storyPreviewUnlocked}
            onToggleStoryPreview={() => setStoryPreviewUnlocked((v) => !v)}
            onPlayStoryChapter={(ch) => setActiveStoryChapter(ch)}
            chatLogs={chatLogs}
            unlockedAchievements={unlockedAchievements}
            hasUnreadStory={hasUnreadStory}
            voiceLang={voiceLang}
            voiceMuted={voiceMuted}
            isVoicePlaying={isVoicePlaying}
            activeCvName={activeCvName}
            jpCvName={currentVoicePack.jpCv}
            cnCvName={currentVoicePack.cnCv}
            onToggleVoiceLang={handleToggleVoiceLang}
            onPlayPreviewVoice={() => playOfficialVoice(dialogueBubble?.voiceSlot || 'CN_042')}
            onToggleVoiceMute={() => {
              const nextMuted = !voiceMuted;
              setVoiceMuted(nextMuted);
              lofiAudio.setVoiceMuted(nextMuted);
            }}
          />
        )}

        {/* RIGHT SIDE: AUTHENTIC ARKNIGHTS 3D-TILTED LOBBY TACTICAL DECK (Operation + Tiles) */}
        {!zenMode && !rightOpen && (
          <PomodoroWidget
            phase={phase}
            secondsLeft={secondsLeft}
            totalSeconds={totalSeconds}
            isRunning={isRunning}
            focusMinutes={focusMinutes}
            shortBreakMinutes={shortBreakMinutes}
            longBreakMinutes={longBreakMinutes}
            todayPomodoros={todayRecord.pomodoros}
            todayMinutes={todayRecord.minutes}
            accentColor={currentOperator.accentColor}
            pendingTodoCount={pendingTodoCount}
            hasUnreadStory={hasUnreadStory}
            unlockedAchievementsCount={unlockedAchievements.length}
            totalAchievementsCount={ACHIEVEMENTS.length}
            operatorCount={OPERATORS.length}
            skinCount={totalSkinsCount}
            onToggleRun={() => {
              const next = !isRunning;
              setIsRunning(next);
              if (next && phase === 'focus') {
                lofiAudio.playArknightsSfx('deploy');
                triggerOperationStartBanner(`${currentOperator.name} · 专注作战部署开始 (${focusMinutes}:00)`);
                setDormActionMode('auto');
                if (stageMode === 'live2d') triggerLive2DAnim('Special');
                playOfficialVoice('CN_018', { mood: 'focus', tag: 'focus' });
              } else {
                lofiAudio.playArknightsSfx('tile');
              }
            }}
            onReset={() => {
              lofiAudio.playArknightsSfx('back');
              setIsRunning(false);
              const s =
                (phase === 'focus'
                  ? focusMinutes
                  : phase === 'shortBreak'
                  ? shortBreakMinutes
                  : longBreakMinutes) * 60;
              setSecondsLeft(s);
              setTotalSeconds(s);
            }}
            onSwitchPhase={(p) => {
              lofiAudio.playArknightsSfx('tile');
              setIsRunning(false);
              setPhase(p);
              setDormActionMode('auto');
              const s = (p === 'focus' ? focusMinutes : p === 'shortBreak' ? shortBreakMinutes : longBreakMinutes) * 60;
              setSecondsLeft(s);
              setTotalSeconds(s);
              if (p !== 'focus') {
                playOfficialVoice('CN_011', { mood: 'sleepy', tag: 'break' });
              }
            }}
            onSkipPhase={() => handlePhaseComplete(true)}
            onUpdateDurations={(f, sb, lb) => {
              const prevActiveSecs =
                (phase === 'focus'
                  ? focusMinutes
                  : phase === 'shortBreak'
                  ? shortBreakMinutes
                  : longBreakMinutes) * 60;
              const nextActiveSecs =
                (phase === 'focus' ? f : phase === 'shortBreak' ? sb : lb) * 60;

              setFocusMinutes(f);
              setShortBreakMinutes(sb);
              setLongBreakMinutes(lb);

              // ALWAYS reflect custom time changes immediately on the clock — even if the timer is running!
              if (nextActiveSecs !== prevActiveSecs) {
                if (!isRunning) {
                  setSecondsLeft(nextActiveSecs);
                  setTotalSeconds(nextActiveSecs);
                } else {
                  const delta = nextActiveSecs - prevActiveSecs;
                  setTotalSeconds(nextActiveSecs);
                  setSecondsLeft((cur) => Math.max(10, Math.min(nextActiveSecs, cur + delta)));
                }
              }
            }}
            onQuickDemo10s={() => {
              lofiAudio.playArknightsSfx('deploy');
              triggerOperationStartBanner(`${currentOperator.name} · 10秒快速演习开始`);
              setPhase('focus');
              setSecondsLeft(10);
              setTotalSeconds(10);
              setIsRunning(true);
              setDormActionMode('auto');
              if (stageMode === 'live2d') triggerLive2DAnim('Special');
              playOfficialVoice('CN_018', { showOfficialSubtitle: false });
              speak('已启动 10 秒体验专注倒计时！马上就能看到结算官方语音与休息动作。', {
                mood: 'happy',
                tag: 'system',
                voiceSlot: 'CN_018',
              });
            }}
            onOpenLeftTab={(tab) => {
              lofiAudio.playArknightsSfx('tile');
              setRightOpen(false);
              setLeftTab((prev) => (prev === tab ? 'none' : tab));
            }}
            onOpenRightTab={(tab) => {
              lofiAudio.playArknightsSfx('tile');
              setLeftTab('none');
              setRightTab(tab);
              setRightOpen(true);
            }}
          />
        )}

        {/* ARKNIGHTS RIGHT TERMINAL OVERLAY: MISSIONS / NOTES / CALENDAR */}
        {!zenMode && (
          <ProductivitySidebar
            isOpen={rightOpen}
            initialTab={rightTab}
            onClose={() => {
              lofiAudio.playArknightsSfx('back');
              setRightOpen(false);
            }}
            accentColor={currentOperator.accentColor}
            currentOperatorId={operatorId}
            todos={todos}
            onAddTodo={(text, priority) => {
              setTodos((prev) => [
                { id: `t-${Date.now()}`, text, completed: false, priority, createdAt: Date.now() },
                ...prev,
              ]);
            }}
            onToggleTodo={(id) => {
              setTodos((prev) =>
                prev.map((t) => {
                  if (t.id !== id) return t;
                  const nextDone = !t.completed;
                  if (nextDone) {
                    unlockAchievement('task_done');
                    addBondExp(15);
                    if (stageMode === 'live2d') triggerLive2DAnim('Interact');
                    else if (stageMode === 'study') triggerDormOneShot('Interact');
                    playOfficialVoice('CN_029', { showOfficialSubtitle: false });
                    const msg =
                      currentOperator.taskDoneLines[
                        Math.floor(Math.random() * currentOperator.taskDoneLines.length)
                      ];
                    speak(msg, { mood: 'happy', tag: 'chat', voiceTag: '待办完成', voiceSlot: 'CN_029' });
                  }
                  return { ...t, completed: nextDone };
                })
              );
            }}
            onDeleteTodo={(id) => setTodos((prev) => prev.filter((t) => t.id !== id))}
            notes={notes}
            onCreateNote={() => {
              const created: NoteItem = {
                id: `n-${Date.now()}`,
                title: `战术随记 #${notes.length + 1}`,
                content: '',
                updatedAt: Date.now(),
              };
              setNotes((prev) => [created, ...prev]);
              unlockAchievement('first_note');
            }}
            onSaveNote={(note) => {
              setNotes((prev) =>
                prev.map((n) => (n.id === note.id ? { ...note, updatedAt: Date.now() } : n))
              );
              if (note.content.trim().length > 4) unlockAchievement('first_note');
            }}
            onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
            focusHistory={focusHistory}
            diaryEntries={diaryEntries}
            onSaveDiary={(dateKey, mood, content) => {
              setDiaryEntries((prev) => ({
                ...prev,
                [dateKey]: {
                  dateKey,
                  mood,
                  content,
                  operatorId,
                  updatedAt: Date.now(),
                },
              }));
              unlockAchievement('first_diary');
              addBondExp(20);
              speak('今天的伴学日记已安全归档进 PRTS 记忆库，谢谢博士分享今天的心情。', {
                mood: 'happy',
                tag: 'chat',
              });
            }}
          />
        )}

        {/* BOTTOM-LEFT AUTHENTIC ARKNIGHTS LOBBY ASSISTANT SPEECH RIBBON */}
        {!zenMode && dialogueBubble && (
          <div className="ak-dialogue-wrap">
            {/* Top floating speaker header & whisper-light ghost controls */}
            <div className="ak-dialogue-head">
              <div className="ak-dialogue-speaker-pill">
                <span className="ak-dialogue-diamond" style={{ background: currentOperator.accentColor }} />
                <strong className="ak-dialogue-name">{dialogueBubble.speaker}</strong>
                <span className="font-mono ak-dialogue-subtag">
                  {dialogueBubble.voiceTag || 'VOICE'}
                </span>
                {isVoicePlaying && (
                  <span className="mini-eq" aria-hidden="true" style={{ marginLeft: 3 }}>
                    <i style={{ background: currentOperator.accentColor }} />
                    <i style={{ background: currentOperator.accentColor }} />
                    <i style={{ background: currentOperator.accentColor }} />
                  </span>
                )}
              </div>

              <div className="ak-dialogue-ghost-actions">
                {dialogueBubble.voiceSlot && (
                  <button
                    className="ak-ghost-icon"
                    title="重播本句官方语音"
                    onClick={() => playOfficialVoice(dialogueBubble.voiceSlot!, { showOfficialSubtitle: false })}
                  >
                    <Volume2 size={13} color={currentOperator.accentColor} />
                  </button>
                )}
                <button className="ak-ghost-icon" title="和干员闲聊" onClick={triggerIdleTopic}>
                  <MessageCircleHeart size={13} />
                </button>
                <button className="ak-ghost-icon" title="喝水补水提醒" onClick={triggerHydrationCheck}>
                  <Droplets size={13} />
                </button>
                <button className="ak-ghost-icon" title="收起对话" onClick={() => setDialogueBubble(null)}>
                  <X size={13} />
                </button>
              </div>
            </div>

            {/* Translucent Arknights fading smoky-glass speech ribbon */}
            <div className="ak-dialogue-box" style={{ '--dlg-accent': currentOperator.accentColor } as React.CSSProperties}>
              <div
                className="ak-dialogue-hairline"
                style={{
                  background: `linear-gradient(90deg, ${currentOperator.accentColor} 0%, rgba(255,255,255,0.28) 42%, transparent 94%)`,
                }}
              />
              <div className="ak-dialogue-text">{dialogueBubble.text}</div>

              {dialogueBubble.choices && dialogueBubble.choices.length > 0 && (
                <div className="ak-dialogue-choices">
                  {dialogueBubble.choices.map((ch, idx) => (
                    <button
                      key={idx}
                      onClick={ch.onSelect}
                      className="ak-choice-btn"
                      style={{ '--dlg-accent': currentOperator.accentColor } as React.CSSProperties}
                    >
                      <span className="ak-choice-diamond" style={{ background: currentOperator.accentColor }} />
                      <span>{ch.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* UNIFIED COLLISION-FREE BOTTOM DOCK */}
        <div className="bottom-dock">
          {!zenMode ? (
            <AudioSceneryBar
              accentColor={currentOperator.accentColor}
              tracks={tracks}
              currentTrackIndex={currentTrackIndex}
              isMusicPlaying={isMusicPlaying}
              musicVolume={musicVolume}
              ambientVolumes={ambientVolumes}
              currentScenery={currentScenery}
              onToggleMusic={handleToggleMusic}
              onSelectTrack={handleSelectTrack}
              onChangeMusicVolume={(v) => {
                setMusicVolume(v);
                lofiAudio.setMusicVolume(v);
              }}
              onImportCustomAudio={handleImportCustomAudio}
              onChangeAmbientVolume={handleChangeAmbientVolume}
              onApplySceneryAmbient={handleApplySceneryAmbient}
              onSelectScenery={handleSelectScenery}
            />
          ) : (
            <div />
          )}

          {/* BOTTOM-RIGHT ARKNIGHTS MODE SWITCHER */}
          <div className="bottom-right-controls">
            {!zenMode && (
              <>
                <div className="ak-mode-switcher">
                  <button
                    className={`ak-mode-btn ${stageMode === 'study' ? 'active' : ''}`}
                    onClick={() => {
                      lofiAudio.playArknightsSfx('tile');
                      setStageMode('study');
                    }}
                    title="长景宿舍伴学模式（可伏案看书/画图纸，也可下椅漫步）"
                  >
                    <BookOpenCheck size={13} />
                    <span>伴学宿舍</span>
                  </button>
                  <button
                    className={`ak-mode-btn ${stageMode === 'live2d' ? 'active' : ''}`}
                    onClick={() => {
                      lofiAudio.playArknightsSfx('tile');
                      setStageMode('live2d');
                    }}
                    title="官方动态 Live2D 骨骼演出"
                  >
                    <Clapperboard size={13} />
                    <span>Live2D</span>
                  </button>
                  <button
                    className={`ak-mode-btn ${stageMode === 'skins' ? 'active' : ''}`}
                    onClick={() => {
                      lofiAudio.playArknightsSfx('tile');
                      setStageMode('skins');
                    }}
                    title="21 套官方高清典藏时装"
                  >
                    <Shirt size={13} />
                    <span className="btn-label-hide-md">时装</span>
                  </button>
                </div>

                <button
                  className="ak-bottom-slab ak-tool-btn"
                  onClick={() => {
                    lofiAudio.playArknightsSfx('tile');
                    const order: StageViewPreset[] = ['portrait', 'full', 'closeup'];
                    setViewPreset(order[(order.indexOf(viewPreset) + 1) % order.length]);
                  }}
                  title="切换镜头景别"
                >
                  {viewPreset === 'full' ? (
                    <ImageIcon size={14} color={currentOperator.accentColor} />
                  ) : (
                    <Camera size={14} color={currentOperator.accentColor} />
                  )}
                  <span className="btn-label-hide-md">{viewPresetLabel}</span>
                </button>
              </>
            )}

            <button
              className="ak-bottom-slab ak-tool-btn"
              onClick={() => {
                lofiAudio.playArknightsSfx('tile');
                setZenMode((z) => !z);
              }}
              title={zenMode ? '恢复明日方舟界面' : '纯净观景模式'}
            >
              {zenMode ? <Eye size={15} color={currentOperator.accentColor} /> : <EyeOff size={15} />}
              {zenMode && <span>恢复界面</span>}
            </button>

            {!zenMode && (
              <button
                className="ak-end-call-btn"
                onClick={() => {
                  lofiAudio.playChime('breakDone');
                  setIsRunning(false);
                  unlockAchievement('graceful_exit');
                  playOfficialVoice('CN_011', { showOfficialSubtitle: false });
                  const farewell =
                    currentOperator.farewellLines[
                      Math.floor(Math.random() * currentOperator.farewellLines.length)
                    ];
                  setEndCallFarewell(farewell);
                }}
              >
                <PhoneOff size={14} />
                <span>结束通讯</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ==================== FULLSCREEN STORY VISUAL NOVEL (ADV) ==================== */}
      {activeStoryChapter && (
        <StoryVisualNovelModal
          operator={currentOperator}
          activeSkin={activeSkin}
          chapter={activeStoryChapter}
          onClose={() => setActiveStoryChapter(null)}
          onComplete={(bonusTrust) => {
            unlockAchievement('story_chapter');
            addBondExp(bonusTrust);
            setBondStates((prev) => {
              const cur = prev[operatorId];
              const done = cur.completedChapters.includes(activeStoryChapter.id)
                ? cur.completedChapters
                : [...cur.completedChapters, activeStoryChapter.id];
              return { ...prev, [operatorId]: { ...cur, completedChapters: done } };
            });
            setActiveStoryChapter(null);
            playOfficialVoice('CN_007', { showOfficialSubtitle: false });
            speak(`很高兴能和博士分享《${activeStoryChapter.title}》的回忆。我们继续一起加油吧！`, {
              mood: 'happy',
              tag: 'story',
              voiceSlot: 'CN_007',
            });
          }}
        />
      )}

      {/* ==================== END CALL SUMMARY MODAL ==================== */}
      {endCallFarewell && (
        <EndCallModal
          operator={currentOperator}
          activeSkin={activeSkin}
          farewellText={endCallFarewell}
          todayPomodoros={todayRecord.pomodoros}
          todayMinutes={todayRecord.minutes}
          completedTodos={todos.filter((t) => t.completed).length}
          bondLevel={bondLevel}
          achievementsCount={unlockedAchievements.length}
          onResumeCall={() => setEndCallFarewell(null)}
        />
      )}

      {/* ==================== ACHIEVEMENT TOAST ==================== */}
      {toastAchievement && (
        <div className="achievement-toast prts-chamfer">
          <div
            style={{
              width: 34,
              height: 34,
              background: 'rgba(245, 158, 11, 0.22)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fbbf24',
              flexShrink: 0,
            }}
          >
            <Trophy size={18} />
          </div>
          <div>
            <div className="font-mono" style={{ fontSize: 10, color: '#fbbf24', letterSpacing: '0.08em' }}>
              MEDAL UNLOCKED // 蚀刻章点亮
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#fff' }}>{toastAchievement.title}</div>
            <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>{toastAchievement.desc}</div>
          </div>
        </div>
      )}
    </div>
  );
}

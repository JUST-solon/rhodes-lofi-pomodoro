import { AchievementDef, AmbientChannelMeta, LofiTrack, SceneryConfig } from '../types';

export const SCENERIES: SceneryConfig[] = [
  {
    id: 'cozy_dorm',
    name: '罗德岛 · 午后阳光宿舍',
    subtitle: 'RHODES DORM // SUNLIT BALCONY',
    image: '/assets/scenery/dorm_sunlit_study.jpg',
    weather: 'sunbeams',
    overlayGradient:
      'linear-gradient(180deg, rgba(14, 18, 26, 0.14) 0%, rgba(14, 18, 26, 0.04) 52%, rgba(10, 12, 18, 0.42) 100%)',
    lampGlowColor: 'rgba(254, 240, 180, 0.18)',
    bgFilter: 'brightness(0.97) saturate(1.03)',
    recommendedAmbient: { wind: 0.18, keyboard: 0.20 },
  },
  {
    id: 'penguin_bar',
    name: '企鹅物流 · 雨夜咖啡书吧',
    subtitle: 'PENGUIN LOUNGE // RAINY NIGHT',
    image: '/assets/scenery/dorm_rainy_cafe.jpg',
    weather: 'rain',
    overlayGradient:
      'linear-gradient(180deg, rgba(10, 12, 18, 0.18) 0%, rgba(12, 10, 16, 0.06) 52%, rgba(8, 8, 14, 0.46) 100%)',
    lampGlowColor: 'rgba(251, 191, 36, 0.22)',
    bgFilter: 'brightness(0.95) saturate(1.04)',
    recommendedAmbient: { rain: 0.34, cafe: 0.28 },
  },
  {
    id: 'kjerag_cabin',
    name: '谢拉格 · 雪夜暖炉书房',
    subtitle: 'KJERAG LODGE // WINTER HEARTH',
    image: '/assets/scenery/dorm_kjerag_hearth.jpg',
    weather: 'snow',
    overlayGradient:
      'linear-gradient(180deg, rgba(12, 12, 16, 0.16) 0%, rgba(14, 12, 16, 0.05) 54%, rgba(8, 8, 12, 0.44) 100%)',
    lampGlowColor: 'rgba(251, 146, 60, 0.22)',
    bgFilter: 'brightness(0.96) saturate(1.04)',
    recommendedAmbient: { fire: 0.40, wind: 0.20 },
  },
  {
    id: 'cozy_canteen',
    name: '罗德岛 · 明亮午后食堂',
    subtitle: 'RHODES CANTEEN // AFTERNOON',
    image: '/assets/scenery/cozy_canteen.png',
    weather: 'sunbeams',
    overlayGradient:
      'linear-gradient(175deg, rgba(251, 191, 36, 0.10) 0%, rgba(18, 20, 28, 0.24) 55%, rgba(8, 10, 16, 0.72) 100%)',
    lampGlowColor: 'rgba(253, 224, 71, 0.20)',
    bgFilter: 'brightness(0.86) saturate(1.04)',
    recommendedAmbient: { cafe: 0.34, keyboard: 0.16 },
  },
  {
    id: 'cozy_courtyard',
    name: '莱茵 · 阳光玻璃温室',
    subtitle: 'SUNLIT CONSERVATORY // GARDEN',
    image: '/assets/scenery/cozy_courtyard.png',
    weather: 'sunbeams',
    overlayGradient:
      'linear-gradient(175deg, rgba(52, 211, 153, 0.08) 0%, rgba(14, 22, 26, 0.26) 55%, rgba(7, 12, 16, 0.74) 100%)',
    lampGlowColor: 'rgba(167, 243, 208, 0.20)',
    bgFilter: 'brightness(0.86) saturate(1.06)',
    recommendedAmbient: { wind: 0.28, cafe: 0.16 },
  },
  {
    id: 'cozy_town_sun',
    name: '泰拉 · 晴日林荫小镇',
    subtitle: 'SUNNY VILLAGE // WEEKEND',
    image: '/assets/scenery/cozy_town_sun.png',
    weather: 'sunbeams',
    overlayGradient:
      'linear-gradient(175deg, rgba(253, 230, 138, 0.10) 0%, rgba(16, 20, 28, 0.24) 55%, rgba(8, 11, 17, 0.74) 100%)',
    lampGlowColor: 'rgba(254, 240, 138, 0.20)',
    bgFilter: 'brightness(0.86) saturate(1.05)',
    recommendedAmbient: { wind: 0.26, cafe: 0.18 },
  },
  {
    id: 'cozy_manor_study',
    name: '维多利亚 · 烛光长桌书房',
    subtitle: 'VICTORIA MANOR // READING HALL',
    image: '/assets/scenery/cozy_manor_study.png',
    weather: 'dust',
    overlayGradient:
      'linear-gradient(175deg, rgba(245, 158, 11, 0.10) 0%, rgba(14, 14, 20, 0.30) 55%, rgba(7, 9, 14, 0.76) 100%)',
    lampGlowColor: 'rgba(251, 191, 36, 0.20)',
    bgFilter: 'brightness(0.84) saturate(1.04)',
    recommendedAmbient: { rain: 0.24, fire: 0.24 },
  },
  {
    id: 'ri_deck_sunset',
    name: '罗德岛舰桥 · 落日余晖',
    subtitle: 'RHODES ISLAND DECK // DUSK',
    image: '/assets/scenery/ri_deck_sunset.png',
    weather: 'sunbeams',
    overlayGradient:
      'linear-gradient(160deg, rgba(251, 146, 60, 0.12) 0%, rgba(15, 18, 30, 0.28) 55%, rgba(8, 10, 18, 0.76) 100%)',
    lampGlowColor: 'rgba(255, 179, 92, 0.22)',
    bgFilter: 'brightness(0.84) saturate(1.10)',
    recommendedAmbient: { wind: 0.28, ship: 0.24 },
  },
];

export const DEFAULT_LOFI_TRACKS: LofiTrack[] = [
  {
    id: 'msr-midnight-tea',
    title: '罗德岛午后茶室 (Rhodes Afternoon)',
    artist: '塞壬唱片 Lo-Fi Session',
    mood: '温暖电钢 · 专注伴学',
    bpm: 74,
    durationLabel: '∞ Loop',
    synthPresetIndex: 0,
  },
  {
    id: 'msr-lungmen-rain',
    title: '龙门雨巷霓虹 (Lungmen Drizzle)',
    artist: '企鹅物流深夜电台',
    mood: '爵士柔缓 · 雨夜思考',
    bpm: 70,
    durationLabel: '∞ Loop',
    synthPresetIndex: 1,
  },
  {
    id: 'msr-deck-sunset',
    title: '甲板黄昏微风 (Sunset Landship)',
    artist: '罗德岛后勤广播部',
    mood: '轻快治愈 · 灵感创作',
    bpm: 80,
    durationLabel: '∞ Loop',
    synthPresetIndex: 2,
  },
  {
    id: 'msr-kazdel-embers',
    title: '卡兹戴尔星火 (Kazdel Embers)',
    artist: '巴别塔旧录音带',
    mood: '深沉内省 · 深夜冲刺',
    bpm: 66,
    durationLabel: '∞ Loop',
    synthPresetIndex: 3,
  },
];

export const AMBIENT_CHANNELS: AmbientChannelMeta[] = [
  { id: 'rain', name: '窗外细雨', subtitle: '敲打宿舍玻璃的柔和雨声', icon: 'CloudRain' },
  { id: 'wind', name: '庭院微风', subtitle: '掠过树叶与甲板的轻风', icon: 'Wind' },
  { id: 'cafe', name: '食堂茶室', subtitle: '远处温暖柔和的日常低语', icon: 'Coffee' },
  { id: 'fire', name: '木屋壁炉', subtitle: '噼啪作响的温暖柴火声', icon: 'Flame' },
  { id: 'keyboard', name: '书桌纸笔', subtitle: '沙沙翻书与轻敲终端节奏', icon: 'Keyboard' },
  { id: 'ship', name: '舰体底噪', subtitle: '罗德岛引擎深沉平稳的共鸣', icon: 'Radio' },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_connect',
    title: '初次接入 PRTS',
    description: '首次与罗德岛干员开启 Lo-Fi 伴学频道',
    icon: 'Radio',
    referenceNote: '致敬原版《Nice to Meet You!》',
  },
  {
    id: 'change_scenery',
    title: '与心仪的日常风景同行',
    description: '首次更换官方日常室内外风景与天气光影',
    icon: 'Image',
    referenceNote: '致敬原版《Work with Your Favorite Background!》',
  },
  {
    id: 'first_pomo',
    title: '呼，作战辛苦了！',
    description: '首次完整完成一轮番茄钟专注周期',
    icon: 'Timer',
    referenceNote: '致敬原版《Whew, Good Job!》',
  },
  {
    id: 'poke_during_focus',
    title: '博士还有闲心摸鱼？',
    description: '在番茄钟专注倒计时期间点击互动干员',
    icon: 'Sparkles',
    referenceNote: "致敬原版《You've Got Time to Distract Me?》",
  },
  {
    id: 'mascot_five',
    title: '它不会说话啦！',
    description: '连续轻敲书桌上的干员专属彩蛋小物 5 次',
    icon: 'HeartHandshake',
    referenceNote: '致敬原版连点桌面玩偶 5 次彩蛋成就',
  },
  {
    id: 'break_chat',
    title: '中场休整时间',
    description: '在休息阶段或点击干员展开语音互动对话',
    icon: 'MessageCircle',
    referenceNote: '致敬原版《Break Time!》',
  },
  {
    id: 'stay_hydrated',
    title: '别忘了补充水分',
    description: '回应干员的喝水/饮品补水提醒互动',
    icon: 'CupSoda',
    referenceNote: "致敬原版《Don't Forget to Stay Hydrated.》",
  },
  {
    id: 'task_done',
    title: '作战清单完成！',
    description: '在右侧待办清单中添加并勾选完成一项任务',
    icon: 'CheckCircle2',
    referenceNote: '致敬原版《Task Complete!》',
  },
  {
    id: 'first_note',
    title: '迈出小小一步',
    description: '在随身备忘录中写下第一条战术灵感笔记',
    icon: 'StickyNote',
    referenceNote: '致敬原版《Small Steps.》',
  },
  {
    id: 'first_diary',
    title: '罗德岛的每一天',
    description: '在专注日历与日志中记录今日的伴学日记',
    icon: 'BookOpen',
    referenceNote: '致敬原版《Everyday Moments.》',
  },
  {
    id: 'custom_audio',
    title: '哦，这是博士喜欢的歌？',
    description: '通过本地导入功能播放属于你的自定义音频',
    icon: 'Music',
    referenceNote: '致敬原版《Oh, Your Favorite Song?》',
  },
  {
    id: 'switch_operator',
    title: '轮换值班干员',
    description: '切换不同主角干员、官方时装或日/中双语配音',
    icon: 'Users',
    referenceNote: '明日方舟多主角与语音扩展',
  },
  {
    id: 'story_chapter',
    title: '倾听干员的心声',
    description: '完整阅读任意一位干员的一话专属人物故事 (ADV)',
    icon: 'BookMarked',
    referenceNote: '主题视觉小说羁绊章节',
  },
  {
    id: 'graceful_exit',
    title: '下次再见，博士',
    description: '使用右下角「结束通讯」按钮完成充满仪式感的告别',
    icon: 'PhoneOff',
    referenceNote: '致敬原版《See You Later.》',
  },
];

export const BOND_EXP_PER_LEVEL = 100;

export function getBondLevelFromExp(exp: number): { level: number; currentExp: number; nextExp: number } {
  const level = Math.floor(exp / BOND_EXP_PER_LEVEL) + 1;
  const currentExp = exp % BOND_EXP_PER_LEVEL;
  return { level, currentExp, nextExp: BOND_EXP_PER_LEVEL };
}

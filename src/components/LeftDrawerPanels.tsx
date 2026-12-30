import React from 'react';
import {
  ArrowLeft,
  Trophy,
  Lock,
  Unlock,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  Shirt,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { VoiceLang } from '../data/officialVoices';
import { getSkinForOperator, OPERATORS } from '../data/operators';
import { ACHIEVEMENTS, getBondLevelFromExp } from '../data/worldData';
import {
  ChatLogEntry,
  OperatorBondState,
  OperatorId,
  OperatorProfile,
  StoryChapter,
} from '../types';

export type LeftDrawerTab = 'none' | 'operators' | 'stories' | 'logs' | 'achievements';

interface LeftDrawerPanelsProps {
  activeTab: LeftDrawerTab;
  onSelectTab: (tab: LeftDrawerTab) => void;
  currentOperator: OperatorProfile;
  selectedSkins: Partial<Record<OperatorId, string>>;
  onSelectSkin: (opId: OperatorId, skinId: string) => void;
  bondStates: Record<OperatorId, OperatorBondState>;
  onSwitchOperator: (id: OperatorId) => void;
  storyPreviewUnlocked: boolean;
  onToggleStoryPreview: () => void;
  onPlayStoryChapter: (chapter: StoryChapter) => void;
  chatLogs: ChatLogEntry[];
  unlockedAchievements: string[];
  hasUnreadStory: boolean;
  voiceLang: VoiceLang;
  voiceMuted: boolean;
  isVoicePlaying: boolean;
  activeCvName: string;
  jpCvName: string;
  cnCvName: string;
  onToggleVoiceLang: (lang: VoiceLang) => void;
  onPlayPreviewVoice: () => void;
  onToggleVoiceMute: () => void;
}

/**
 * Authentic Arknights Slide-Over Terminal Overlay!
 * Uses the iconic Arknights top-left Black-and-White "◀ 返回 // BACK" bar and high-contrast slab headers.
 */
export const LeftDrawerPanels: React.FC<LeftDrawerPanelsProps> = ({
  activeTab,
  onSelectTab,
  currentOperator,
  selectedSkins,
  onSelectSkin,
  bondStates,
  onSwitchOperator,
  storyPreviewUnlocked,
  onToggleStoryPreview,
  onPlayStoryChapter,
  chatLogs,
  unlockedAchievements,
  voiceLang,
  voiceMuted,
  isVoicePlaying,
  activeCvName,
  jpCvName,
  cnCvName,
  onToggleVoiceLang,
  onPlayPreviewVoice,
  onToggleVoiceMute,
}) => {
  if (activeTab === 'none') return null;

  const currentBond = bondStates[currentOperator.id];
  const { level: currentLevel, currentExp, nextExp } = getBondLevelFromExp(currentBond.exp);
  const activeSkin = getSkinForOperator(currentOperator, selectedSkins[currentOperator.id]);

  const titleMap: Record<Exclude<LeftDrawerTab, 'none'>, { cn: string; en: string; sub: string }> = {
    operators: {
      cn: '干员轮换与时装衣柜',
      en: 'RHODES // OPERATORS',
      sub: '6 位官方人气干员 · 21 套官方高清时装 · 日/中官方语音',
    },
    stories: {
      cn: `${currentOperator.name} · 干员档案剧情`,
      en: 'PRTS // ARCHIVE ADV',
      sub: currentOperator.title,
    },
    logs: {
      cn: 'PRTS 协作通讯日志',
      en: 'PRTS // COMMS LOG',
      sub: `共归档 ${chatLogs.length} 条通话与伴学互动瞬间`,
    },
    achievements: {
      cn: '罗德岛蚀刻章套组',
      en: 'RHODES // MEDALS',
      sub: `已蚀刻 ${unlockedAchievements.length} / ${ACHIEVEMENTS.length} 枚伴学成就`,
    },
  };

  const meta = titleMap[activeTab];

  return (
    <div className="ak-terminal-drawer ak-terminal-left">
      {/* Iconic Arknights Top Black-and-White Return Bar */}
      <div className="ak-terminal-topbar">
        <button className="ak-back-bar-btn" onClick={() => onSelectTab('none')}>
          <ArrowLeft size={16} strokeWidth={2.5} />
          <span>返回</span>
          <span className="font-mono ak-back-en">BACK</span>
        </button>
        <div className="ak-terminal-bar-code font-mono">{meta.en}</div>
      </div>

      {/* Crisp White Arknights Section Header Slab */}
      <div className="ak-terminal-header-white">
        <div className="ak-terminal-title-cn">{meta.cn}</div>
        <div className="ak-terminal-title-sub">{meta.sub}</div>
        <div className="ak-hazard-line" style={{ background: currentOperator.accentColor }} />
      </div>

      {/* Scrollable Body */}
      <div className="ak-terminal-body">
        {/* ================= OPERATORS & SKINS ================= */}
        {activeTab === 'operators' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Current Operator Official Skins */}
            <div className="ak-section-card" style={{ borderLeft: `4px solid ${currentOperator.accentColor}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                <Shirt size={14} color={currentOperator.accentColor} />
                <span>{currentOperator.name} · 官方时装换装</span>
                <span className="font-mono" style={{ fontSize: 10, color: '#94a3b8', marginLeft: 'auto' }}>
                  {activeSkin.series}
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {currentOperator.skins.map((sk) => {
                  const selected = sk.id === activeSkin.id;
                  return (
                    <button
                      key={sk.id}
                      onClick={() => onSelectSkin(currentOperator.id, sk.id)}
                      className={`ak-skin-choice ${selected ? 'active' : ''}`}
                      style={selected ? { borderColor: currentOperator.accentColor } : undefined}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{sk.name}</div>
                      <div className="font-mono" style={{ fontSize: 9.5, opacity: 0.72, marginTop: 2 }}>
                        {sk.series}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* All 6 Official Operators */}
            {OPERATORS.map((op) => {
              const isCurrent = op.id === currentOperator.id;
              const b = bondStates[op.id];
              const { level, currentExp, nextExp } = getBondLevelFromExp(b.exp);

              return (
                <button
                  key={op.id}
                  onClick={() => onSwitchOperator(op.id)}
                  className={`ak-operator-row ${isCurrent ? 'active' : ''}`}
                  style={{ borderLeftColor: op.accentColor }}
                >
                  <div className="ak-op-thumb" style={{ borderColor: op.accentColor }}>
                    <img src={op.avatar} alt={op.name} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                        <strong style={{ fontSize: 14.5 }}>{op.name}</strong>
                        <span className="font-mono" style={{ fontSize: 10, color: op.accentColor }}>
                          {op.codename}
                        </span>
                      </div>
                      {isCurrent ? (
                        <span className="ak-tag-white font-mono">ASSISTANT</span>
                      ) : (
                        <span className="font-mono" style={{ fontSize: 10, color: '#94a3b8' }}>
                          {op.skins.length} SKINS
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                      {op.faction} · 桌面彩蛋：{op.mascotName}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8' }}>
                        <span className="font-mono">TRUST LV.{level}</span>
                        <span className="font-mono">
                          ARCHIVE {b.completedChapters.length}/{op.chapters.length} · {currentExp}/{nextExp}
                        </span>
                      </div>
                      <div className="ak-progress-thin">
                        <div style={{ width: `${(currentExp / nextExp) * 100}%`, background: op.accentColor }} />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ================= OPERATOR ARCHIVE PROFILE, VOICE & STORY CHAPTERS (ADV) ================= */}
        {activeTab === 'stories' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {/* Moved Operator Assistant Profile, Trust Level & JP/CN Voice Card inside 干员档案! */}
            <div className="ak-doctor-plate ak-archive-profile-card">
              <div className="ak-plate-topbar">
                <span className="font-mono ak-plate-code">ASSISTANT // {currentOperator.codename}</span>
                <span className="font-mono ak-plate-cv">CV · {activeCvName}</span>
              </div>

              <div className="ak-plate-identity" style={{ cursor: 'default' }}>
                <div className="ak-lv-diamond" style={{ borderColor: currentOperator.accentColor }}>
                  <span className="font-mono ak-lv-lbl">LV</span>
                  <strong className="font-mono ak-lv-num">{currentLevel}</strong>
                </div>

                <div className="ak-avatar-box" style={{ borderColor: currentOperator.accentColor }}>
                  <img src={currentOperator.avatar} alt={currentOperator.name} />
                  <span className="live-dot" />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 }}>
                    <strong className="ak-op-name">{currentOperator.name}</strong>
                    <span className="font-mono ak-trust-pct">
                      TRUST {Math.round((currentExp / nextExp) * 100)}%
                    </span>
                  </div>
                  <div className="ak-op-faction">{currentOperator.faction}</div>
                  <div className="ak-progress-thin" style={{ marginTop: 5 }}>
                    <div
                      style={{
                        width: `${(currentExp / nextExp) * 100}%`,
                        background: currentOperator.accentColor,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Official JP / CN Voice Selector Strip */}
              <div className="ak-voice-row">
                <div className="ak-voice-seg">
                  <button
                    className={`ak-seg-btn ${voiceLang === 'jp' ? 'active' : ''}`}
                    onClick={() => onToggleVoiceLang('jp')}
                    title={`官方日语配音 (${jpCvName})`}
                  >
                    JP 日配
                  </button>
                  <button
                    className={`ak-seg-btn ${voiceLang === 'cn' ? 'active' : ''}`}
                    onClick={() => onToggleVoiceLang('cn')}
                    title={`官方中文配音 (${cnCvName})`}
                  >
                    CN 中配
                  </button>
                </div>

                <button className="ak-voice-play-btn" onClick={onPlayPreviewVoice} title="试听干员官方语音">
                  <Play size={10} fill="currentColor" />
                  <span>{isVoicePlaying ? '语音播报中…' : '试听语音'}</span>
                </button>

                <button
                  className="ak-micro-btn"
                  style={{ marginLeft: 'auto' }}
                  onClick={onToggleVoiceMute}
                  title={voiceMuted ? '取消配音静音' : '静音干员配音'}
                >
                  {voiceMuted ? <VolumeX size={12} color="#e53935" /> : <Volume2 size={12} color={currentOperator.accentColor} />}
                </button>
              </div>
            </div>

            <div className="ak-section-card" style={{ borderLeft: `4px solid ${currentOperator.accentColor}` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="font-mono" style={{ fontSize: 11, color: currentOperator.accentColor, fontWeight: 700 }}>
                  ARCHIVE // STORY CHAPTERS
                </span>
                <button onClick={onToggleStoryPreview} className="ak-inline-btn">
                  {storyPreviewUnlocked ? <Unlock size={12} /> : <Sparkles size={12} />}
                  {storyPreviewUnlocked ? '全章直通已开启' : '开启全章直通'}
                </button>
              </div>
              <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>
                专注陪伴累积干员信赖，解锁专属 Lo-Fi 视觉小说剧情。
              </div>
            </div>

            {currentOperator.chapters.map((ch) => {
              const isUnlocked = storyPreviewUnlocked || currentLevel >= ch.requiredBondLevel;
              const isDone = currentBond.completedChapters.includes(ch.id);

              return (
                <div
                  key={ch.id}
                  className="ak-section-card"
                  style={{
                    opacity: isUnlocked ? 1 : 0.65,
                    borderLeft: `3px solid ${isDone ? '#10b981' : isUnlocked ? currentOperator.accentColor : '#475569'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="font-mono" style={{ fontSize: 10.5, color: currentOperator.accentColor }}>
                      {ch.subtitle}
                    </span>
                    {isDone ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: '#34d399' }}>
                        <CheckCircle2 size={12} /> CLEAR
                      </span>
                    ) : !isUnlocked ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: '#94a3b8' }}>
                        <Lock size={12} /> LV.{ch.requiredBondLevel}
                      </span>
                    ) : (
                      <span className="font-mono" style={{ fontSize: 10, background: '#f4c430', color: '#111', padding: '1px 5px', fontWeight: 700 }}>
                        NEW
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 5 }}>{ch.title}</div>
                  <p style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, marginTop: 4 }}>{ch.summary}</p>

                  <button
                    disabled={!isUnlocked}
                    onClick={() => onPlayStoryChapter(ch)}
                    className={isUnlocked ? 'ak-btn-white' : 'ak-btn-dark'}
                    style={{ marginTop: 10, width: '100%' }}
                  >
                    <PlayCircle size={14} />
                    {isDone ? '重新回味本话剧情' : isUnlocked ? '进入剧情演出 (ADV)' : `提升至 Lv.${ch.requiredBondLevel} 解锁`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= COMMS LOGS ================= */}
        {activeTab === 'logs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {chatLogs.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', fontSize: 12.5, padding: 24 }}>
                暂无通讯记录。点击画面中的干员或开启专注作战即可展开对话。
              </div>
            ) : (
              [...chatLogs].reverse().map((log) => {
                const op = OPERATORS.find((o) => o.id === log.operatorId);
                const timeStr = new Date(log.timestamp).toLocaleTimeString('zh-CN', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={log.id}
                    className="ak-section-card"
                    style={{ borderLeft: `3px solid ${op?.accentColor || '#00b4ff'}` }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                      <strong style={{ color: op?.accentColor || '#00b4ff' }}>{log.speaker}</strong>
                      <span className="font-mono" style={{ color: '#64748b', fontSize: 10 }}>
                        {timeStr}
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, lineHeight: 1.55, color: '#e2e8f0' }}>{log.text}</div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= MEDALS ================= */}
        {activeTab === 'achievements' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className="ak-section-card"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    borderLeft: `3px solid ${unlocked ? '#f4c430' : '#334155'}`,
                    opacity: unlocked ? 1 : 0.62,
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: unlocked ? '#f4c430' : 'rgba(255,255,255,0.06)',
                      color: unlocked ? '#11141a' : '#64748b',
                    }}
                  >
                    <Trophy size={16} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <strong style={{ fontSize: 12.5, color: unlocked ? '#ffffff' : '#cbd5e1' }}>{ach.title}</strong>
                      {unlocked && (
                        <span className="font-mono" style={{ fontSize: 9.5, background: '#f4c430', color: '#111', padding: '1px 5px', fontWeight: 700 }}>
                          ETCHED
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2, lineHeight: 1.4 }}>{ach.description}</div>
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: 3 }}>{ach.referenceNote}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

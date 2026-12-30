import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Users,
  CheckSquare,
  BookOpen,
  StickyNote,
  Trophy,
  MessageSquareText,
  ChevronRight,
  EyeOff,
  Eye,
} from 'lucide-react';
import { TimerPhase } from '../types';
import { LeftDrawerTab } from './LeftDrawerPanels';

export type RightTerminalTab = 'todo' | 'notes' | 'calendar';

interface PomodoroWidgetProps {
  phase: TimerPhase;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  todayPomodoros: number;
  todayMinutes: number;
  accentColor: string;
  pendingTodoCount: number;
  hasUnreadStory: boolean;
  unlockedAchievementsCount: number;
  totalAchievementsCount: number;
  operatorCount: number;
  skinCount: number;
  onToggleRun: () => void;
  onReset: () => void;
  onSwitchPhase: (p: TimerPhase) => void;
  onSkipPhase: () => void;
  onUpdateDurations: (focus: number, shortB: number, longB: number) => void;
  onQuickDemo10s: () => void;
  onOpenLeftTab: (tab: LeftDrawerTab) => void;
  onOpenRightTab: (tab: RightTerminalTab) => void;
}

/**
 * Authentic Arknights (明日方舟) Main Lobby Right-Side 3D-Tilted Tactical Deck!
 * Features:
 * - Top Sanity / Chrono Telemetry Strip
 * - Pure-White Iconic "专注作战 / OPERATION" Hero Slab (like Arknights' iconic white Terminal card!)
 * - Asymmetric White & Charcoal Arknights Lobby Tiles (干员 / 任务 / 档案 / 手记 / 蚀刻章 / 通讯录)
 */
export const PomodoroWidget: React.FC<PomodoroWidgetProps> = ({
  phase,
  secondsLeft,
  totalSeconds,
  isRunning,
  focusMinutes,
  shortBreakMinutes,
  longBreakMinutes,
  todayPomodoros,
  todayMinutes,
  accentColor,
  pendingTodoCount,
  hasUnreadStory,
  unlockedAchievementsCount,
  totalAchievementsCount,
  operatorCount,
  skinCount,
  onToggleRun,
  onReset,
  onSwitchPhase,
  onSkipPhase,
  onUpdateDurations,
  onQuickDemo10s,
  onOpenLeftTab,
  onOpenRightTab,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [tilesCollapsed, setTilesCollapsed] = useState(false);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds)) : 0;

  const phaseTitle =
    phase === 'focus'
      ? isRunning
        ? '专注作战中'
        : '开始专注'
      : phase === 'shortBreak'
      ? '中场短休'
      : '长休补给';

  const phaseSub =
    phase === 'focus' ? 'OPERATION // FOCUS' : phase === 'shortBreak' ? 'REST // SHORT BREAK' : 'REST // LONG BREAK';

  return (
    <div className="ak-lobby-deck-perspective">
      <div className="ak-lobby-deck">
        {/* TOP SANITY & TELEMETRY BAR (Matte Obsidian Arknights Header) */}
        <div className="ak-sanity-strip">
          <div className="ak-sanity-left">
            <span className="ak-led-square" style={{ background: isRunning ? accentColor : '#94a3b8' }} />
            <span className="font-mono ak-sanity-code">PRTS // SANITY</span>
            <span className="font-mono ak-sanity-val">
              {todayPomodoros} <small>CYCLES · {todayMinutes}m</small>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              className={`ak-micro-btn ${showSettings ? 'active' : ''}`}
              title="自定义番茄钟时长"
              onClick={() => setShowSettings((v) => !v)}
            >
              <SlidersHorizontal size={12} />
            </button>
            <button
              className="ak-micro-btn"
              title={tilesCollapsed ? '展开明日方舟主菜单' : '收起下方主菜单'}
              onClick={() => setTilesCollapsed((v) => !v)}
            >
              {tilesCollapsed ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>
          </div>
        </div>

        {/* HERO PURE-WHITE ARKNIGHTS OPERATION SLAB (Iconic 明日方舟「终端 / 作战」风格!) */}
        <div className="ak-hero-op-slab">
          {/* Oversized faint Arknights background watermark */}
          <span className="ak-tile-watermark font-mono" aria-hidden="true">
            OPERATION
          </span>

          {/* Top Bar inside White Slab: Phase Mode Tabs */}
          <div className="ak-hero-top-row">
            <span className="font-mono ak-hero-eyebrow">{phaseSub}</span>
            <div className="ak-phase-tabs">
              {(
                [
                  ['focus', '专注'],
                  ['shortBreak', '短休'],
                  ['longBreak', '长休'],
                ] as [TimerPhase, string][]
              ).map(([p, label]) => (
                <button
                  key={p}
                  onClick={() => onSwitchPhase(p)}
                  className={`ak-phase-tab ${phase === p ? 'active' : ''}`}
                  style={phase === p ? { background: '#14171d', color: '#ffffff' } : undefined}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Center Row: Bold Arknights Heading + Oversized Tabular Timer + Deploy Trigger */}
          <div className="ak-hero-main-row">
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div className="ak-hero-title">{phaseTitle}</div>
              <div className="ak-hero-clock font-mono">{formatted}</div>
            </div>

            <div className="ak-hero-actions">
              <button
                onClick={onToggleRun}
                className="ak-deploy-primary-btn"
                style={{
                  background: isRunning ? '#14171d' : accentColor,
                  color: isRunning ? '#ffffff' : '#080c12',
                }}
                title={isRunning ? '暂停计时' : '部署专注作战（触发官方语音与书桌伴学）'}
              >
                {isRunning ? <Pause size={17} /> : <Play size={17} style={{ marginLeft: 2 }} />}
                <span>{isRunning ? '暂停' : '部署'}</span>
                <ChevronRight size={14} />
              </button>

              <div className="ak-hero-sub-btns">
                <button className="ak-white-sub-btn" onClick={onReset} title="重置计时">
                  <RotateCcw size={12} /> 重置
                </button>
                <button className="ak-white-sub-btn" onClick={onSkipPhase} title="跳过并结算本轮">
                  <SkipForward size={12} /> 结算
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Segmented Progress Strip */}
          <div className="ak-hero-progress">
            <div
              className="ak-hero-progress-fill"
              style={{
                width: `${progress * 100}%`,
                background: phase === 'focus' ? accentColor : '#10b981',
              }}
            />
          </div>

          {/* Collapsible Settings Drawer inside Hero Slab */}
          {showSettings && (
            <div className="ak-hero-settings">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                <label className="ak-setting-label">
                  专注(分)
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={focusMinutes}
                    onChange={(e) =>
                      onUpdateDurations(Math.max(1, Number(e.target.value) || 25), shortBreakMinutes, longBreakMinutes)
                    }
                    className="ak-light-input"
                  />
                </label>
                <label className="ak-setting-label">
                  短休(分)
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={shortBreakMinutes}
                    onChange={(e) =>
                      onUpdateDurations(focusMinutes, Math.max(1, Number(e.target.value) || 5), longBreakMinutes)
                    }
                    className="ak-light-input"
                  />
                </label>
                <label className="ak-setting-label">
                  长休(分)
                  <input
                    type="number"
                    min={5}
                    max={45}
                    value={longBreakMinutes}
                    onChange={(e) =>
                      onUpdateDurations(focusMinutes, shortBreakMinutes, Math.max(5, Number(e.target.value) || 15))
                    }
                    className="ak-light-input"
                  />
                </label>
              </div>
              <button className="ak-demo-btn" onClick={onQuickDemo10s}>
                <Sparkles size={12} />
                10 秒作战体验（立即测试结算语音与休息动作）
              </button>
            </div>
          )}
        </div>

        {/* ASYMMETRIC ARKNIGHTS LOBBY TACTICAL TILES (干员 / 任务 / 档案 / 手记 / 蚀刻章 / 通讯录) */}
        {!tilesCollapsed && (
          <div className="ak-lobby-grid">
            {/* Row 1: Two Crisp Pure-White Primary Arknights Tiles */}
            <button className="ak-tile ak-tile-white" onClick={() => onOpenLeftTab('operators')}>
              <span className="ak-tile-bg-en font-mono">OPERATORS</span>
              <div className="ak-tile-top">
                <Users size={16} />
                <span className="font-mono ak-tile-count">{operatorCount} OP</span>
              </div>
              <div className="ak-tile-cn">干员轮换</div>
              <div className="ak-tile-sub">{skinCount} 套官方时装</div>
            </button>

            <button className="ak-tile ak-tile-white" onClick={() => onOpenRightTab('todo')}>
              <span className="ak-tile-bg-en font-mono">MISSIONS</span>
              <div className="ak-tile-top">
                <CheckSquare size={16} />
                {pendingTodoCount > 0 && (
                  <span className="ak-tile-badge" style={{ background: accentColor, color: '#080c12' }}>
                    {pendingTodoCount}
                  </span>
                )}
              </div>
              <div className="ak-tile-cn">作战任务</div>
              <div className="ak-tile-sub">待办清单 · 专注目标</div>
            </button>

            {/* Row 2: Charcoal Dark + White Split Tiles */}
            <button className="ak-tile ak-tile-dark" onClick={() => onOpenLeftTab('stories')}>
              <span className="ak-tile-bg-en font-mono">ARCHIVE</span>
              <div className="ak-tile-top">
                <BookOpen size={16} color={accentColor} />
                {hasUnreadStory && <span className="ak-red-pip" />}
              </div>
              <div className="ak-tile-cn">干员档案</div>
              <div className="ak-tile-sub">Lo-Fi 剧情演出 (ADV)</div>
            </button>

            <button className="ak-tile ak-tile-dark" onClick={() => onOpenRightTab('notes')}>
              <span className="ak-tile-bg-en font-mono">RECORDS</span>
              <div className="ak-tile-top">
                <StickyNote size={16} color="#f4c430" />
                <span className="font-mono ak-tile-count">LOG</span>
              </div>
              <div className="ak-tile-cn">战地手记</div>
              <div className="ak-tile-sub">随身笔记 · 伴学日历</div>
            </button>

            {/* Row 3: Compact Matte-Black Utility Strip with Diagonal Hazard Accent */}
            <div className="ak-lobby-footer-row">
              <button className="ak-strip-tile" onClick={() => onOpenLeftTab('achievements')}>
                <Trophy size={13} color="#f4c430" />
                <span>蚀刻章</span>
                <span className="font-mono ak-strip-num">
                  {unlockedAchievementsCount}/{totalAchievementsCount}
                </span>
              </button>
              <button className="ak-strip-tile" onClick={() => onOpenLeftTab('logs')}>
                <MessageSquareText size={13} color={accentColor} />
                <span>通讯记录</span>
                <span className="font-mono ak-strip-num">COMMS</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

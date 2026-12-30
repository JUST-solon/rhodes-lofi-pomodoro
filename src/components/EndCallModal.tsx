import React from 'react';
import { PhoneOff, RotateCcw, Sparkles, Clock, CheckCircle2, Trophy } from 'lucide-react';
import { OperatorProfile, OperatorSkin } from '../types';

interface EndCallModalProps {
  operator: OperatorProfile;
  activeSkin: OperatorSkin;
  farewellText: string;
  todayPomodoros: number;
  todayMinutes: number;
  completedTodos: number;
  bondLevel: number;
  achievementsCount: number;
  onResumeCall: () => void;
}

export const EndCallModal: React.FC<EndCallModalProps> = ({
  operator,
  activeSkin,
  farewellText,
  todayPomodoros,
  todayMinutes,
  completedTodos,
  bondLevel,
  achievementsCount,
  onResumeCall,
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(5, 8, 15, 0.88)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        animation: 'fadeIn 0.25s ease',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: 'min(640px, 100%)',
          overflow: 'hidden',
          borderColor: `${operator.accentColor}66`,
          display: 'grid',
          gridTemplateColumns: '210px 1fr',
        }}
      >
        {/* Left Operator Portrait */}
        <div
          style={{
            position: 'relative',
            background: `linear-gradient(160deg, ${operator.accentColor}30, #0b101b)`,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            overflow: 'hidden',
            minHeight: 330,
          }}
        >
          <img
            src={activeSkin.image}
            alt={operator.name}
            style={{
              height: '95%',
              width: 'auto',
              objectFit: 'contain',
              filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.65))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 12,
              left: 12,
              right: 12,
              padding: '6px 10px',
              borderRadius: 8,
              background: 'rgba(8, 12, 20, 0.82)',
              fontSize: 11.5,
              textAlign: 'center',
            }}
          >
            <strong style={{ color: operator.accentColor }}>{operator.name}</strong> · 信赖 Lv.{bondLevel}
          </div>
        </div>

        {/* Right Summary & Farewell */}
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fb7185', fontSize: 12, fontWeight: 700 }}>
              <PhoneOff size={15} /> PRTS 协作通话已归档
            </div>
            <h2 className="font-serif" style={{ fontSize: 22, marginTop: 6 }}>
              今天也辛苦了，博士
            </h2>
            <p
              style={{
                marginTop: 12,
                padding: '12px 14px',
                borderRadius: 12,
                background: 'rgba(255,255,255,0.05)',
                borderLeft: `3px solid ${operator.accentColor}`,
                fontSize: 13.5,
                lineHeight: 1.7,
                color: '#e2e8f0',
              }}
            >
              “{farewellText}”
            </p>
          </div>

          {/* Stats grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#94a3b8' }}>
                <Clock size={12} color={operator.accentColor} /> 今日专注时长
              </div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 3 }}>
                {todayMinutes} <span style={{ fontSize: 11, fontWeight: 400 }}>分钟 ({todayPomodoros}轮)</span>
              </div>
            </div>
            <div style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#94a3b8' }}>
                <CheckCircle2 size={12} color="#34d399" /> 清单完成数
              </div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 3 }}>
                {completedTodos} <span style={{ fontSize: 11, fontWeight: 400 }}>项待办</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: '#94a3b8' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Trophy size={13} color="#fbbf24" /> 已蚀刻勋章：{achievementsCount} 枚
            </span>
            <span>所有进度已自动保存至本地</span>
          </div>

          <button
            className="btn-primary"
            style={{ width: '100%', padding: '11px 16px', background: operator.accentColor }}
            onClick={onResumeCall}
          >
            <RotateCcw size={15} /> 重新接入协作通话 · 继续陪伴
            <Sparkles size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

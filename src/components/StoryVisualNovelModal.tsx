import React, { useEffect, useState } from 'react';
import { ChevronRight, Sparkles, X, Award } from 'lucide-react';
import { SCENERIES } from '../data/worldData';
import { OperatorProfile, OperatorSkin, StoryChapter, StoryChoice } from '../types';

interface StoryVisualNovelModalProps {
  operator: OperatorProfile;
  activeSkin: OperatorSkin;
  chapter: StoryChapter;
  onComplete: (bonusTrust: number) => void;
  onClose: () => void;
}

interface ActiveDialogueStep {
  speaker: string;
  text: string;
  artVariant: 'base' | 'e2';
  choices?: StoryChoice[];
}

export const StoryVisualNovelModal: React.FC<StoryVisualNovelModalProps> = ({
  operator,
  activeSkin,
  chapter,
  onComplete,
  onClose,
}) => {
  const [queue, setQueue] = useState<ActiveDialogueStep[]>(() =>
    chapter.lines.map((l) => ({
      speaker: l.speaker === 'operator' ? operator.name : l.speaker === 'doctor' ? '博士' : '',
      text: l.text,
      artVariant: l.artVariant || 'base',
      choices: l.choices,
    }))
  );
  const [index, setIndex] = useState(0);
  const [revealedChars, setRevealedChars] = useState(0);
  const [earnedTrust, setEarnedTrust] = useState(30);
  const [finished, setFinished] = useState(false);

  const currentStep = queue[index];
  const fullText = currentStep?.text || '';
  const isTyping = revealedChars < fullText.length;

  const sceneryObj = SCENERIES.find((s) => s.id === chapter.sceneryId) || SCENERIES[0];
  const showcaseSkin = operator.skins[operator.skins.length - 1] || activeSkin;

  useEffect(() => {
    setRevealedChars(0);
  }, [index, queue]);

  useEffect(() => {
    if (!currentStep || finished) return;
    if (revealedChars >= fullText.length) return;
    const timer = window.setTimeout(() => {
      setRevealedChars((c) => Math.min(fullText.length, c + 2));
    }, 24);
    return () => clearTimeout(timer);
  }, [revealedChars, fullText, currentStep, finished]);

  const handleAdvance = () => {
    if (finished || !currentStep) return;
    if (isTyping) {
      setRevealedChars(fullText.length);
      return;
    }
    if (currentStep.choices && currentStep.choices.length > 0) return;

    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
    } else {
      setFinished(true);
    }
  };

  const handlePickChoice = (choice: StoryChoice) => {
    setEarnedTrust((t) => t + choice.trustBonus);
    const inserted: ActiveDialogueStep[] = choice.replyLines.map((rl) => ({
      speaker: choice.replySpeaker,
      text: rl.text,
      artVariant: currentStep.artVariant,
    }));
    const nextQueue = [...queue.slice(0, index + 1), ...inserted, ...queue.slice(index + 1)];
    nextQueue[index] = { ...nextQueue[index], choices: undefined };
    setQueue(nextQueue);
    setIndex((i) => i + 1);
  };

  const artSrc = currentStep?.artVariant === 'e2' ? showcaseSkin.image : activeSkin.image;

  return (
    <div className="vn-overlay" onClick={handleAdvance}>
      <div className="vn-bg" style={{ backgroundImage: `url(${sceneryObj.image})` }} />
      <div className="vn-vignette" />

      {/* Top Chapter Banner */}
      <div
        style={{
          position: 'absolute',
          top: 20,
          left: 24,
          right: 24,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="glass-panel" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="font-mono" style={{ fontSize: 11, color: operator.accentColor, fontWeight: 700 }}>
            {chapter.subtitle}
          </span>
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>{chapter.title}</span>
          <span className="font-mono" style={{ fontSize: 11, color: '#94a3b8' }}>
            {Math.min(index + 1, queue.length)} / {queue.length}
          </span>
        </div>

        <button className="btn-soft" onClick={onClose}>
          <X size={15} /> 返回伴学书桌
        </button>
      </div>

      {/* Official Arknights High-Res Character Illustration */}
      <img
        src={artSrc}
        alt={operator.name}
        className="vn-character-art"
        style={{
          opacity: currentStep?.speaker === '' ? 0.65 : 1,
          transform:
            currentStep?.artVariant === 'e2'
              ? 'translateX(-50%) scale(1.04)'
              : 'translateX(-50%) scale(1.0)',
        }}
      />

      {/* Dialogue or Finish Card */}
      {finished ? (
        <div
          className="vn-dialogue-panel"
          style={{ textAlign: 'center', padding: '28px 32px' }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '5px 14px',
              borderRadius: 99,
              background: `${operator.accentColor}25`,
              color: operator.accentColor,
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 10,
            }}
          >
            <Award size={15} /> 故事章节阅读完成
          </div>
          <h3 className="font-serif" style={{ fontSize: 22, marginBottom: 8 }}>
            {chapter.title}
          </h3>
          <p style={{ fontSize: 13.5, color: '#cbd5e1', marginBottom: 18 }}>
            与 <strong>{operator.name}</strong> 的羁绊更加深厚了！获得{' '}
            <strong style={{ color: operator.accentColor }}>+{earnedTrust} 信赖值 EXP</strong>
          </p>
          <button
            className="btn-primary"
            style={{ background: operator.accentColor, padding: '10px 26px', fontSize: 14 }}
            onClick={() => onComplete(earnedTrust)}
          >
            <Sparkles size={15} /> 收下这份回忆，回到书桌
          </button>
        </div>
      ) : (
        <div className="vn-dialogue-panel" onClick={(e) => e.stopPropagation()}>
          {!isTyping && currentStep?.choices && currentStep.choices.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 16 }}>
              {currentStep.choices.map((ch, ci) => (
                <button
                  key={ci}
                  onClick={() => handlePickChoice(ch)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    padding: '12px 16px',
                    borderRadius: 11,
                    background: `linear-gradient(90deg, ${operator.accentColor}24, rgba(255,255,255,0.06))`,
                    border: `1px solid ${operator.accentColor}80`,
                    color: '#fff',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  <span>▸ {ch.text}</span>
                  <span style={{ fontSize: 11, color: operator.accentColor, fontWeight: 700 }}>
                    +{ch.trustBonus} 信赖
                  </span>
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            {currentStep?.speaker ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '3px 12px',
                  borderRadius: 6,
                  background: `${operator.accentColor}26`,
                  borderLeft: `3px solid ${operator.accentColor}`,
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#fff',
                }}
              >
                {currentStep.speaker}
              </div>
            ) : (
              <span className="font-mono" style={{ fontSize: 11, color: '#94a3b8', letterSpacing: '0.12em' }}>
                NARRATION // RHODES ARCHIVE
              </span>
            )}
          </div>

          <div
            className="font-serif"
            onClick={handleAdvance}
            style={{
              minHeight: 74,
              fontSize: 16.5,
              lineHeight: 1.85,
              color: currentStep?.speaker ? '#f8fafc' : '#cbd5e1',
              fontStyle: currentStep?.speaker ? 'normal' : 'italic',
              cursor: 'pointer',
            }}
          >
            {fullText.slice(0, revealedChars)}
            {isTyping && <span style={{ color: operator.accentColor }}>▍</span>}
          </div>

          {(!currentStep?.choices || isTyping) && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 6 }}>
              <button
                onClick={handleAdvance}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  background: 'transparent',
                  border: 'none',
                  color: operator.accentColor,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {isTyping ? '显示全文' : index + 1 < queue.length ? '点击继续' : '完成本话'}
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

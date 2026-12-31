import React from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { OperatorId, OperatorProfile, StudyPropMode } from '../types';

const ORNAMENT_IMAGES: Record<OperatorId, string> = {
  amiya: '/assets/desk/ornament_amiya.png',
  texas: '/assets/desk/ornament_texas.png',
  wisadel: '/assets/desk/ornament_wisadel.png',
  kaltsit: '/assets/desk/ornament_kaltsit.png',
  exusiai: '/assets/desk/ornament_exusiai.png',
  muelsyse: '/assets/desk/ornament_muelsyse.png',
};

interface StudyChairBackProps {
  accentColor: string;
  isFocusing: boolean;
}

/**
 * High-resolution illustrated Mid-Century Modern Executive Leather & Walnut Study Chair
 * grounded cleanly on the wooden dorm floor behind the seated Spine operator.
 */
export const StudyChairBack: React.FC<StudyChairBackProps> = ({ accentColor, isFocusing }) => {
  return (
    <div className="dorm-chair-grounded" aria-hidden="true">
      {/* Grounded contact shadow beneath five-star brass swivel casters */}
      <div className="dorm-chair-floor-shadow" />
      {/* Subtle warm ambient rim when focusing */}
      {isFocusing && (
        <div
          className="dorm-chair-focus-aura"
          style={{ background: `radial-gradient(ellipse at center, ${accentColor}2e 0%, transparent 72%)` }}
        />
      )}
      <img
        src="/assets/desk/luxury_chair.png"
        alt="Executive Study Chair"
        className="dorm-chair-img"
        draggable={false}
      />
    </div>
  );
};

interface StudyDeskFrontProps {
  operator: OperatorProfile;
  studyPropMode: StudyPropMode;
  isFocusing: boolean;
  isMusicPlaying: boolean;
  mascotClicks: number;
  onToggleStudyProp: (mode: StudyPropMode) => void;
  onClickMascot: (e: React.MouseEvent) => void;
}

/**
 * High-resolution illustrated Luxury Walnut & Brushed-Brass Executive Study Desk:
 * - Articulated brass architect lamp (with live warm glow cone) & artisanal coffee mug (with gentle rising steam)
 * - Stitched dark-charcoal leather blotter mat holding either the illustrated Leather Tome or Architectural Blueprint Board
 * - Operator-exclusive high-detail collectible sculpture on the right desk side (clickable Easter egg)
 */
export const StudyDeskFront: React.FC<StudyDeskFrontProps> = ({
  operator,
  studyPropMode,
  isFocusing,
  mascotClicks,
  onToggleStudyProp,
  onClickMascot,
}) => {
  const accent = operator.accentColor;
  const ornamentSrc = ORNAMENT_IMAGES[operator.id];

  return (
    <div className="dorm-desk-grounded">
      {/* Grounded ambient contact shadow under the 4 tapered walnut legs */}
      <div className="dorm-desk-floor-shadow" aria-hidden="true" />

      {/* Warm soft lamp cone spilling naturally from the brushed-brass architect shade onto the desk */}
      <div
        className="dorm-desk-lamp-glow"
        style={{
          background: `radial-gradient(ellipse 48% 58% at 46% 32%, rgba(254, 238, 178, ${
            isFocusing ? '0.32' : '0.16'
          }) 0%, rgba(251, 191, 36, 0.08) 46%, transparent 72%)`,
        }}
        aria-hidden="true"
      />

      {/* Main High-Res Luxury Walnut & Brass Study Desk Artwork */}
      <img
        src="/assets/desk/luxury_desk.png"
        alt="Luxury Walnut Architect Desk"
        className="dorm-desk-img"
        draggable={false}
      />

      {/* Delicate animated steam rising softly from the artisanal Japanese coffee mug */}
      <svg className="dorm-coffee-steam" viewBox="0 0 36 42" width="32" height="38" aria-hidden="true">
        <path
          className="steam-wisp w1"
          d="M12 36 C7 26, 17 18, 11 6"
          stroke="rgba(255, 250, 240, 0.55)"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          className="steam-wisp w2"
          d="M22 38 C26 28, 18 20, 23 8"
          stroke="rgba(255, 250, 240, 0.38)"
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
        />
      </svg>

      {/* CENTER DESK MAT: High-Res Illustrated Open Tome OR Illuminated Architectural Blueprint Board */}
      <div className="dorm-desk-center-prop">
        {studyPropMode === 'read' ? (
          <div className={`dorm-prop-art-wrap ${isFocusing ? 'is-reading-active' : ''}`} title="专注看书研读中">
            <img
              src="/assets/desk/luxury_book.png"
              alt="Open Illustrated Tome"
              className="dorm-prop-art-img dorm-prop-book"
              draggable={false}
            />
            {/* Soft animated reading light sweep when Focus is active */}
            {isFocusing && <div className="dorm-book-shimmer" aria-hidden="true" />}
          </div>
        ) : (
          <div className={`dorm-prop-art-wrap ${isFocusing ? 'is-drafting-active' : ''}`} title="专注绘制工程图纸中">
            <img
              src="/assets/desk/luxury_blueprint.png"
              alt="Architectural Blueprint Board"
              className="dorm-prop-art-img dorm-prop-blueprint"
              draggable={false}
            />
            {/* Subtle luminous drafting scan shimmer when Focus is active */}
            {isFocusing && (
              <div
                className="dorm-blueprint-pulse"
                style={{ boxShadow: `0 0 18px ${accent}55, inset 0 0 14px ${accent}33` }}
                aria-hidden="true"
              />
            )}
          </div>
        )}
      </div>

      {/* RIGHT DESK: Operator-Exclusive High-Detail Collectible Ornament (Clickable 5x Easter Egg) */}
      <button
        className="dorm-desk-mascot-btn"
        onClick={onClickMascot}
        title={`${operator.mascotHint} (${mascotClicks}/5)`}
      >
        <img
          src={ornamentSrc}
          alt={operator.mascotName}
          className={`dorm-ornament-img ${operator.id === 'wisadel' || operator.id === 'kaltsit' ? 'ornament-gentle-glow' : ''}`}
          draggable={false}
        />
        <span className="dorm-mascot-chip font-mono">
          {operator.mascotName} {mascotClicks}/5
        </span>
      </button>

      {/* Crisp Arknights Black/White Study Prop Switcher mounted cleanly under the walnut tabletop apron */}
      <div className="dorm-desk-prop-bar">
        <button
          className={`ak-prop-btn ${studyPropMode === 'read' ? 'active' : ''}`}
          onClick={() => onToggleStudyProp('read')}
        >
          <BookOpen size={11} /> 看书研读
        </button>
        <button
          className={`ak-prop-btn ${studyPropMode === 'blueprint' ? 'active' : ''}`}
          onClick={() => onToggleStudyProp('blueprint')}
        >
          <Compass size={11} /> 绘制图纸
        </button>
      </div>
    </div>
  );
};

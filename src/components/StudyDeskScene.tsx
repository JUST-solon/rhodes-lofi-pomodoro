import React from 'react';
import { BookOpen, Compass } from 'lucide-react';
import { OperatorProfile, StudyPropMode } from '../types';

interface StudyChairBackProps {
  accentColor: string;
  isFocusing: boolean;
}

/**
 * Anime-illustrated Rhodes Island Wooden & Fabric Study Chair grounded directly on the dorm floor (bottom: 215px).
 * Matches the warm cel-shaded linework of our panoramic dorm rooms so the operator sits IN the chair naturally!
 */
export const StudyChairBack: React.FC<StudyChairBackProps> = ({ accentColor, isFocusing }) => {
  return (
    <div className="dorm-chair-grounded" aria-hidden="true">
      <svg viewBox="0 0 180 225" width="170" height="212" className="study-chair-svg">
        <defs>
          <linearGradient id="chairWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9c7352" />
            <stop offset="100%" stopColor="#694832" />
          </linearGradient>
          <linearGradient id="chairFabric" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b4454" />
            <stop offset="100%" stopColor="#252c38" />
          </linearGradient>
        </defs>

        {/* Grounded contact shadow on wooden floorboards */}
        <ellipse cx="90" cy="215" rx="64" ry="8" fill="rgba(20, 14, 10, 0.36)" />

        {/* Wooden splayed legs planted squarely on the oak floor */}
        <line x1="46" y1="146" x2="36" y2="213" stroke="#533726" strokeWidth="8" strokeLinecap="round" />
        <line x1="134" y1="146" x2="144" y2="213" stroke="#533726" strokeWidth="8" strokeLinecap="round" />
        <line x1="56" y1="148" x2="50" y2="208" stroke="#6f4d36" strokeWidth="6" strokeLinecap="round" />
        <line x1="124" y1="148" x2="130" y2="208" stroke="#6f4d36" strokeWidth="6" strokeLinecap="round" />
        <line x1="43" y1="184" x2="137" y2="184" stroke="#5c3e2b" strokeWidth="4.5" strokeLinecap="round" />

        {/* Tall comfortable ergonomic wooden backrest framing seated operator nicely */}
        <rect
          x="32"
          y="10"
          width="116"
          height="130"
          rx="16"
          fill="url(#chairWood)"
          stroke="#3b271a"
          strokeWidth="2.5"
        />
        {/* Cushioned upholstered backrest */}
        <rect
          x="40"
          y="18"
          width="100"
          height="114"
          rx="11"
          fill="url(#chairFabric)"
          stroke="#1d222c"
          strokeWidth="2"
        />
        {/* Subtle Rhodes Island accent tag on headrest */}
        <rect x="74" y="25" width="32" height="4" rx="2" fill={accentColor} opacity={isFocusing ? 0.95 : 0.65} />
        <line x1="48" y1="62" x2="132" y2="62" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
        <line x1="48" y1="96" x2="132" y2="96" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />

        {/* Wooden armrests */}
        <rect x="20" y="114" width="18" height="10" rx="4" fill="url(#chairWood)" stroke="#3b271a" strokeWidth="2" />
        <rect x="142" y="114" width="18" height="10" rx="4" fill="url(#chairWood)" stroke="#3b271a" strokeWidth="2" />

        {/* Seat cushion platform */}
        <rect
          x="28"
          y="132"
          width="124"
          height="18"
          rx="6"
          fill="#2d3442"
          stroke="#1d222c"
          strokeWidth="2"
        />
        <rect x="32" y="144" width="116" height="7" rx="2" fill="url(#chairWood)" stroke="#3b271a" strokeWidth="1.5" />
      </svg>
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
 * Grounded Warm-Oak Anime Study Desk standing physically on the wooden floor (bottom: 190px, width: 440px).
 * Seated operator sits cleanly BEHIND the desk tabletop (z=3 < desk z=4);
 * Walking/standing operator hops down onto the front floor IN FRONT OF the desk (z=6 > desk z=4)!
 */
export const StudyDeskFront: React.FC<StudyDeskFrontProps> = ({
  operator,
  studyPropMode,
  isFocusing,
  isMusicPlaying,
  mascotClicks,
  onToggleStudyProp,
  onClickMascot,
}) => {
  const accent = operator.accentColor;

  return (
    <div className="dorm-desk-grounded">
      {/* Subtle warm lamp pool spilling onto the tabletop */}
      <div
        className="dorm-desk-lamp-glow"
        style={{
          background: `radial-gradient(ellipse 50% 55% at 24% 48%, rgba(254, 240, 178, ${
            isFocusing ? '0.28' : '0.14'
          }) 0%, rgba(251, 191, 36, 0.05) 48%, transparent 72%)`,
        }}
      />

      {/* Grounded Oak Desk Illustration with real tapered legs & floor shadow */}
      <svg viewBox="0 0 460 176" width="460" height="176" className="dorm-desk-svg" aria-hidden="true">
        <defs>
          <linearGradient id="oakTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c49a6c" />
            <stop offset="100%" stopColor="#a07449" />
          </linearGradient>
          <linearGradient id="oakFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8d623b" />
            <stop offset="100%" stopColor="#6a4629" />
          </linearGradient>
          <linearGradient id="deskModesty" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#583923" />
            <stop offset="100%" stopColor="#3c2617" />
          </linearGradient>
        </defs>

        {/* Grounded contact shadow cast on the room wooden floor */}
        <ellipse cx="230" cy="168" rx="212" ry="10" fill="rgba(20, 13, 8, 0.34)" />

        {/* Back modesty panel hiding seated dangling legs cleanly */}
        <rect x="40" y="76" width="380" height="68" fill="url(#deskModesty)" stroke="#2e1d12" strokeWidth="2" />

        {/* Sturdy tapered wooden desk legs standing right on the floor */}
        <polygon points="24,68 42,68 36,166 20,166" fill="url(#oakFront)" stroke="#382315" strokeWidth="2" />
        <polygon points="418,68 436,68 440,166 424,166" fill="url(#oakFront)" stroke="#382315" strokeWidth="2" />
        {/* Side wooden drawer unit on right leg */}
        <rect x="336" y="72" width="84" height="72" rx="2" fill="url(#oakFront)" stroke="#382315" strokeWidth="2" />
        <line x1="342" y1="108" x2="414" y2="108" stroke="#382315" strokeWidth="1.6" />
        <rect x="368" y="86" width="20" height="4" rx="2" fill="#e2e8f0" opacity="0.85" />
        <rect x="368" y="122" width="20" height="4" rx="2" fill="#e2e8f0" opacity="0.85" />

        {/* Beveled Oak Tabletop */}
        <polygon
          points="24,20 436,20 452,66 8,66"
          fill="url(#oakTop)"
          stroke="#462d1b"
          strokeWidth="2.2"
        />
        {/* Crisp front edge lip */}
        <rect x="8" y="66" width="444" height="12" rx="2" fill="url(#oakFront)" stroke="#382315" strokeWidth="2" />
        <line x1="12" y1="67" x2="448" y2="67" stroke="rgba(255,244,225,0.45)" strokeWidth="1" />

        {/* Clean Dark-Slate Rhodes Tactical Desk Mat */}
        <polygon
          points="126,26 334,26 346,62 114,62"
          fill="#1f2734"
          stroke="#11161f"
          strokeWidth="1.6"
        />
        <polyline points="124,58 119,58 121,50" fill="none" stroke={accent} strokeWidth="2" opacity="0.9" />
        <polyline points="336,58 341,58 339,50" fill="none" stroke={accent} strokeWidth="2" opacity="0.9" />
      </svg>

      {/* LEFT SIDE OF DESK: Articulated Architect Lamp + Steaming Rhodes Mug */}
      <div className="dorm-desk-lamp-mug" aria-hidden="true">
        <svg viewBox="0 0 116 96" width="110" height="92">
          {/* Lamp base & arm */}
          <ellipse cx="26" cy="82" rx="18" ry="5" fill="#2d3645" stroke="#151921" strokeWidth="1.5" />
          <line x1="26" y1="80" x2="18" y2="44" stroke="#475569" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="18" y1="44" x2="52" y2="20" stroke="#64748b" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="18" cy="44" r="3.6" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1" />
          {/* Shade & warm bulb */}
          <path d="M44 16 L66 13 L73 29 L41 31 Z" fill="#273140" stroke="#11161f" strokeWidth="1.6" />
          <ellipse cx="57" cy="30" rx="12" ry="4" fill={isFocusing ? '#fef08a' : '#fcd34d'} opacity="0.95" />

          {/* Steaming Rhodes Ceramic Mug */}
          <g transform="translate(72, 55)">
            <path className="steam-wisp w1" d="M8 -2 C5 -9, 12 -14, 8 -22" stroke="rgba(255,255,255,0.65)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path className="steam-wisp w2" d="M15 -1 C18 -8, 12 -14, 16 -23" stroke="rgba(255,255,255,0.48)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <path d="M22 7 C29 7, 29 20, 22 20" stroke="#e2e8f0" strokeWidth="2.6" fill="none" />
            <rect x="2" y="3" width="21" height="24" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="1.4" />
            <rect x="2" y="12" width="21" height="5" fill={accent} />
            <ellipse cx="12.5" cy="3" rx="10" ry="2.6" fill="#5c2d16" stroke="#cbd5e1" strokeWidth="1" />
          </g>
        </svg>
      </div>

      {/* CENTER DESK: ANIMATED 3D PAGE-TURNING BOOK OR LIVE-DRAWING BLUEPRINT */}
      <div className="dorm-desk-center-prop">
        {studyPropMode === 'read' ? (
          <div className={`dorm-book-mini ${isFocusing ? 'is-reading-active' : ''}`} title="专注看书中 · 点击下方可切换画图纸">
            <div className="dorm-book-cover" style={{ borderColor: `${accent}cc` }}>
              <div className="book-page book-page-left">
                <div className="page-header-line" style={{ background: accent }} />
                <div className="page-text-lines">
                  <span style={{ width: '88%' }} />
                  <span style={{ width: '94%' }} />
                  <span style={{ width: '72%' }} />
                  <span style={{ width: '86%' }} />
                </div>
              </div>
              <div className="book-gutter">
                <div className="book-ribbon" style={{ background: accent, height: 52 }} />
              </div>
              <div className="book-page book-page-right">
                <div className="page-text-lines">
                  <span style={{ width: '92%' }} />
                  <span style={{ width: '78%' }} />
                  <span style={{ width: '95%' }} />
                  <span style={{ width: '70%' }} />
                </div>
              </div>
              <div className="book-turning-page">
                <div className="page-text-lines">
                  <span style={{ width: '85%' }} />
                  <span style={{ width: '70%' }} />
                  <span style={{ width: '90%' }} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`dorm-blueprint-mini ${isFocusing ? 'is-drafting-active' : ''}`} title="专注绘制图纸中">
            <svg viewBox="0 0 220 74" width="196" height="66" className="blueprint-svg">
              <rect x="8" y="6" width="200" height="62" rx="2" fill="#0d2b48" stroke={accent} strokeWidth="1.4" />
              <g stroke="rgba(125, 211, 252, 0.18)" strokeWidth="0.6">
                <line x1="8" y1="26" x2="208" y2="26" />
                <line x1="8" y1="48" x2="208" y2="48" />
                <line x1="58" y1="6" x2="58" y2="68" />
                <line x1="108" y1="6" x2="108" y2="68" />
                <line x1="158" y1="6" x2="158" y2="68" />
              </g>
              <path className="bp-draw-line bp-line-1" d="M24 56 L24 24 L68 14 L106 30 L106 56 Z" fill="none" stroke="#e0f2fe" strokeWidth="1.5" />
              <circle className="bp-draw-line bp-line-2" cx="148" cy="36" r="18" fill="none" stroke={accent} strokeWidth="1.6" />
              <path className="bp-draw-line bp-line-3" d="M132 36 L164 36 M148 20 L148 52 M36 44 L94 44" fill="none" stroke="#7dd3fc" strokeWidth="1.1" strokeDasharray="3 2" />
              <g className="bp-gliding-pen">
                <circle cx="0" cy="0" r="2.8" fill={accent} />
                <line x1="0" y1="0" x2="20" y2="-22" stroke="#f8fafc" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="4" y1="-5" x2="13" y2="-15" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        )}
      </div>

      {/* RIGHT SIDE OF DESK: Clickable Operator Signature Mascot */}
      <button
        className="dorm-desk-mascot-btn"
        onClick={onClickMascot}
        title={`${operator.mascotHint} (${mascotClicks}/5)`}
      >
        <svg viewBox="0 0 110 88" width="90" height="72">
          {operator.id === 'amiya' && (
            <g>
              <ellipse cx="48" cy="64" rx="22" ry="14" fill="#826f5e" stroke="#241c17" strokeWidth="1.8" />
              <polygon points="36,52 41,38 46,52" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
              <polygon points="46,50 52,35 58,51" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
              <circle cx="62" cy="62" r="2.3" fill="#18181b" />
              <circle cx="58" cy="66" r="2" fill="#fb7185" opacity="0.55" />
            </g>
          )}
          {operator.id === 'texas' && (
            <g>
              <rect x="58" y="30" width="26" height="46" rx="2" fill="#dc2626" stroke="#450a0a" strokeWidth="1.6" />
              <rect x="63" y="40" width="16" height="10" rx="1" fill="#fef08a" />
              <line x1="65" y1="30" x2="61" y2="17" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="72" y1="30" x2="74" y2="15" stroke="#451a03" strokeWidth="2.4" strokeLinecap="round" />
              <ellipse cx="34" cy="60" rx="16" ry="19" fill="#181e2c" stroke="#f59e0b" strokeWidth="1.4" />
              <ellipse cx="34" cy="63" rx="10" ry="13" fill="#f8fafc" />
              <rect x="23" y="48" width="22" height="5.5" rx="2" fill="#09090b" />
              <polygon points="30,56 38,56 34,61" fill="#f59e0b" />
            </g>
          )}
          {operator.id === 'wisadel' && (
            <g className="mascot-float-svg">
              <ellipse cx="52" cy="52" rx="24" ry="8" fill="none" stroke="#fbbf24" strokeWidth="1.8" transform="rotate(-18 52 52)" />
              <polygon points="52,28 66,52 52,76 38,52" fill="#e11d48" stroke="#fecdd3" strokeWidth="1.6" />
            </g>
          )}
          {operator.id === 'kaltsit' && (
            <g>
              <rect x="34" y="24" width="32" height="50" rx="16" fill="rgba(209,250,229,0.22)" stroke="#10b981" strokeWidth="1.6" />
              <polygon className="mascot-float-svg" points="50,34 58,50 50,66 42,50" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.3" />
              <rect x="30" y="72" width="40" height="8" rx="3" fill="#1e293b" />
            </g>
          )}
          {operator.id === 'exusiai' && (
            <g>
              <rect x="14" y="46" width="44" height="30" rx="4" fill="#1e293b" stroke="#fb7185" strokeWidth="1.4" />
              <circle cx="34" cy="61" r="11" fill="#09090b" stroke="#475569" strokeWidth="1.2" className={isMusicPlaying ? 'vinyl-spin' : ''} />
              <circle cx="34" cy="61" r="3.5" fill="#fb7185" />
              <ellipse cx="80" cy="72" rx="20" ry="6" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
              <polygon points="66,70 94,70 84,54" fill="#f59e0b" stroke="#92400e" strokeWidth="1.4" />
            </g>
          )}
          {operator.id === 'muelsyse' && (
            <g>
              <path d="M36 74 L32 34 L68 34 L64 74 Z" fill="rgba(186, 230, 253, 0.25)" stroke="#38bdf8" strokeWidth="1.6" />
              <path d="M50 72 C46 58, 38 48, 38 38 C46 42, 50 50, 50 58 C52 46, 60 40, 66 36 C64 48, 56 58, 52 72 Z" fill="#34d399" />
              <circle cx="44" cy="48" r="2.2" fill="#e0f2fe" />
              <circle cx="57" cy="44" r="1.8" fill="#e0f2fe" />
            </g>
          )}
        </svg>
        <span className="dorm-mascot-chip font-mono">
          {operator.mascotName} {mascotClicks}/5
        </span>
      </button>

      {/* Crisp Arknights Black/White Study Prop Switcher mounted cleanly on the front desk apron */}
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

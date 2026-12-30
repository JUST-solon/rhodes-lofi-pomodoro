import React, { useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Music,
  CloudRain,
  Image as ImageIcon,
  Upload,
  Volume2,
  Sparkles,
  X,
} from 'lucide-react';
import { AMBIENT_CHANNELS, SCENERIES } from '../data/worldData';
import { AmbientChannelId, LofiTrack, SceneryConfig, SceneryId } from '../types';

interface AudioSceneryBarProps {
  accentColor: string;
  tracks: LofiTrack[];
  currentTrackIndex: number;
  isMusicPlaying: boolean;
  musicVolume: number;
  ambientVolumes: Record<AmbientChannelId, number>;
  currentScenery: SceneryConfig;
  onToggleMusic: () => void;
  onSelectTrack: (idx: number) => void;
  onChangeMusicVolume: (vol: number) => void;
  onImportCustomAudio: (file: File) => void;
  onChangeAmbientVolume: (ch: AmbientChannelId, vol: number) => void;
  onApplySceneryAmbient: () => void;
  onSelectScenery: (id: SceneryId) => void;
}

export const AudioSceneryBar: React.FC<AudioSceneryBarProps> = ({
  accentColor,
  tracks,
  currentTrackIndex,
  isMusicPlaying,
  musicVolume,
  ambientVolumes,
  currentScenery,
  onToggleMusic,
  onSelectTrack,
  onChangeMusicVolume,
  onImportCustomAudio,
  onChangeAmbientVolume,
  onApplySceneryAmbient,
  onSelectScenery,
}) => {
  const [openPopover, setOpenPopover] = useState<'none' | 'audio' | 'scenery'>('none');
  const [audioTab, setAudioTab] = useState<'music' | 'ambient'>('music');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTrack = tracks[currentTrackIndex] || tracks[0];
  const activeAmbientCount = Object.values(ambientVolumes).filter((v) => v > 0.02).length;

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/mp3,audio/mpeg,audio/wav,audio/flac,audio/ogg,audio/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportCustomAudio(f);
          e.target.value = '';
        }}
      />

      {/* ARKNIGHTS AUDIO & AMBIENT POPOVER */}
      {openPopover === 'audio' && (
        <div className="audio-popover ak-popover-panel">
          <div className="ak-popover-header">
            <div style={{ display: 'flex', gap: 5 }}>
              <button
                onClick={() => setAudioTab('music')}
                className={`ak-subtab-btn ${audioTab === 'music' ? 'active' : ''}`}
              >
                塞壬 MSR 歌单
              </button>
              <button
                onClick={() => setAudioTab('ambient')}
                className={`ak-subtab-btn ${audioTab === 'ambient' ? 'active' : ''}`}
              >
                泰拉环境音 ({activeAmbientCount})
              </button>
            </div>
            <button className="ak-micro-btn" onClick={() => setOpenPopover('none')}>
              <X size={13} />
            </button>
          </div>

          <div style={{ padding: 14 }}>
            {audioTab === 'music' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Volume2 size={15} color={accentColor} />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={musicVolume}
                    onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                    style={{ flex: 1 }}
                  />
                  <span className="font-mono" style={{ fontSize: 11, color: '#94a3b8', width: 32 }}>
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {tracks.map((tr, idx) => {
                    const isCurrent = idx === currentTrackIndex;
                    return (
                      <button
                        key={tr.id}
                        onClick={() => onSelectTrack(idx)}
                        className="ak-section-card"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          cursor: 'pointer',
                          borderLeft: `3px solid ${isCurrent ? accentColor : 'transparent'}`,
                          background: isCurrent ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)',
                          color: '#eef3fa',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 700 }}>{tr.title}</div>
                          <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>
                            {tr.artist} · {tr.mood}
                          </div>
                        </div>
                        <span className="font-mono" style={{ fontSize: 10, color: isCurrent ? accentColor : '#64748b' }}>
                          {isCurrent && isMusicPlaying ? 'ON AIR' : tr.durationLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  className="ak-btn-dark"
                  style={{ width: '100%', borderStyle: 'dashed' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} color={accentColor} />
                  导入本地音乐 (.mp3 / .wav / .flac)
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <button className="ak-btn-white" style={{ width: '100%', fontSize: 12 }} onClick={onApplySceneryAmbient}>
                  <Sparkles size={13} />
                  一键匹配当前宿舍环境音 ({currentScenery.name.split('·')[0].trim()})
                </button>

                {AMBIENT_CHANNELS.map((ch) => {
                  const val = ambientVolumes[ch.id] || 0;
                  return (
                    <div key={ch.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span>
                          <strong style={{ color: val > 0 ? '#fff' : '#cbd5e1' }}>{ch.name}</strong>
                          <span style={{ color: '#64748b', fontSize: 10.5, marginLeft: 6 }}>{ch.subtitle}</span>
                        </span>
                        <span className="font-mono" style={{ fontSize: 10.5, color: val > 0 ? accentColor : '#64748b' }}>
                          {Math.round(val * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.02}
                        value={val}
                        onChange={(e) => onChangeAmbientVolume(ch.id, Number(e.target.value))}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ARKNIGHTS DORMITORY SCENERY PICKER POPOVER */}
      {openPopover === 'scenery' && (
        <div className="scenery-popover ak-popover-panel">
          <div className="ak-popover-header">
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#11141a' }}>罗德岛宿舍 & 泰拉风景切换</div>
              <div className="font-mono" style={{ fontSize: 9.5, color: '#475569' }}>
                前 3 项为专属横版长景宿舍 · 支持干员下椅漫步与镜头平移
              </div>
            </div>
            <button className="ak-micro-btn" onClick={() => setOpenPopover('none')}>
              <X size={13} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: 14 }}>
            {SCENERIES.map((sc, idx) => {
              const active = sc.id === currentScenery.id;
              const isPanoramicDorm = idx < 3;
              return (
                <button
                  key={sc.id}
                  onClick={() => onSelectScenery(sc.id)}
                  style={{
                    position: 'relative',
                    height: 84,
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: active ? `2px solid ${accentColor}` : '1px solid rgba(255,255,255,0.14)',
                    padding: 0,
                    textAlign: 'left',
                    background: '#0f172a',
                  }}
                >
                  <img
                    src={sc.image}
                    alt={sc.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      filter: active ? 'brightness(0.92)' : 'brightness(0.68)',
                    }}
                  />
                  {isPanoramicDorm && (
                    <span
                      className="font-mono"
                      style={{
                        position: 'absolute',
                        top: 5,
                        right: 5,
                        fontSize: 9,
                        padding: '1px 5px',
                        background: '#f4f6f9',
                        color: '#11141a',
                        fontWeight: 700,
                      }}
                    >
                      长景宿舍
                    </span>
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(10,12,18,0.92) 0%, transparent 62%)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      padding: '7px 9px',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#fff' }}>{sc.name}</div>
                    <div className="font-mono" style={{ fontSize: 9, color: active ? accentColor : '#cbd5e1' }}>
                      {sc.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* BOTTOM-LEFT CRISP ARKNIGHTS AUDIO & DORMITORY BAR */}
      <div className="bottom-left-bar">
        <div className="ak-bottom-slab audio-pill-track">
          <span className="font-mono ak-msr-badge">MSR</span>
          <button
            className="ak-micro-btn"
            onClick={() => onSelectTrack((currentTrackIndex - 1 + tracks.length) % tracks.length)}
            title="上一曲"
          >
            <SkipBack size={12} />
          </button>
          <button
            onClick={onToggleMusic}
            className="ak-play-sq-btn"
            style={{
              background: isMusicPlaying ? accentColor : '#f4f6f9',
              color: '#0e1116',
            }}
            title={isMusicPlaying ? '暂停音乐' : '播放塞壬 Lo-Fi'}
          >
            {isMusicPlaying ? <Pause size={13} /> : <Play size={13} style={{ marginLeft: 1 }} />}
          </button>
          <button
            className="ak-micro-btn"
            onClick={() => onSelectTrack((currentTrackIndex + 1) % tracks.length)}
            title="下一曲"
          >
            <SkipForward size={12} />
          </button>

          <div
            className="audio-track-meta"
            onClick={() => {
              setAudioTab('music');
              setOpenPopover((p) => (p === 'audio' ? 'none' : 'audio'));
            }}
            style={{ cursor: 'pointer', maxWidth: 158, overflow: 'hidden', paddingLeft: 2 }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {activeTrack.title}
            </div>
            <div className="font-mono" style={{ fontSize: 9.5, color: '#94a3b8' }}>
              {isMusicPlaying ? 'ON AIR // LO-FI' : 'MONSTER SIREN'}
            </div>
          </div>

          <button
            className={`ak-micro-btn ${openPopover === 'audio' && audioTab === 'music' ? 'active' : ''}`}
            onClick={() => {
              setAudioTab('music');
              setOpenPopover((p) => (p === 'audio' && audioTab === 'music' ? 'none' : 'audio'));
            }}
            title="歌单与本地导入"
          >
            <Music size={13} />
          </button>
          <button
            className={`ak-micro-btn ${openPopover === 'audio' && audioTab === 'ambient' ? 'active' : ''}`}
            style={{ position: 'relative' }}
            onClick={() => {
              setAudioTab('ambient');
              setOpenPopover((p) => (p === 'audio' && audioTab === 'ambient' ? 'none' : 'audio'));
            }}
            title="环境白噪音混音"
          >
            <CloudRain size={13} />
            {activeAmbientCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 2,
                  width: 5,
                  height: 5,
                  background: accentColor,
                }}
              />
            )}
          </button>
        </div>

        {/* Crisp White/Black Dormitory Room Switcher */}
        <button
          className="ak-bottom-slab ak-scenery-btn"
          style={{ borderColor: openPopover === 'scenery' ? accentColor : undefined }}
          onClick={() => setOpenPopover((p) => (p === 'scenery' ? 'none' : 'scenery'))}
          title="切换长景宿舍房间与风景"
        >
          <ImageIcon size={14} color={accentColor} />
          <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#f8fafc' }}>
              {currentScenery.name.split('·')[1]?.trim() || currentScenery.name}
            </div>
            <div className="scenery-sub-hide-sm font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>
              DORM ROOM
            </div>
          </div>
        </button>
      </div>
    </>
  );
};

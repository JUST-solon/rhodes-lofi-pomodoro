import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  StickyNote,
  CalendarDays,
  Plus,
  Trash2,
  Check,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Flag,
} from 'lucide-react';
import { DiaryEntry, FocusDayRecord, NoteItem, OperatorId, TodoItem } from '../types';
import { RightTerminalTab } from './PomodoroWidget';

interface ProductivitySidebarProps {
  isOpen: boolean;
  initialTab?: RightTerminalTab;
  onClose: () => void;
  accentColor: string;
  currentOperatorId: OperatorId;
  todos: TodoItem[];
  onAddTodo: (text: string, priority: 'normal' | 'high') => void;
  onToggleTodo: (id: string) => void;
  onDeleteTodo: (id: string) => void;
  notes: NoteItem[];
  onSaveNote: (note: NoteItem) => void;
  onCreateNote: () => void;
  onDeleteNote: (id: string) => void;
  diaryEntries: Record<string, DiaryEntry>;
  onSaveDiary: (dateKey: string, mood: DiaryEntry['mood'], content: string) => void;
  focusHistory: Record<string, FocusDayRecord>;
}

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Authentic Arknights Right-Side Terminal Overlay for Missions (To-Do), Notes, and Calendar Diary!
 */
export const ProductivitySidebar: React.FC<ProductivitySidebarProps> = ({
  isOpen,
  initialTab = 'todo',
  onClose,
  accentColor,
  todos,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
  notes,
  onSaveNote,
  onCreateNote,
  onDeleteNote,
  diaryEntries,
  onSaveDiary,
  focusHistory,
}) => {
  const [tab, setTab] = useState<RightTerminalTab>(initialTab);
  const [todoText, setTodoText] = useState('');
  const [todoHigh, setTodoHigh] = useState(false);

  const [selectedNoteId, setSelectedNoteId] = useState<string>(notes[0]?.id || '');
  const activeNote = notes.find((n) => n.id === selectedNoteId) || notes[0];

  const today = new Date();
  const [calMonth, setCalMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDateKey, setSelectedDateKey] = useState(getDateKey(today));

  const currentDiary = diaryEntries[selectedDateKey];
  const [diaryDraft, setDiaryDraft] = useState(currentDiary?.content || '');
  const [diaryMood, setDiaryMood] = useState<DiaryEntry['mood']>(currentDiary?.mood || 'focused');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  const handleSelectDate = (dk: string) => {
    setSelectedDateKey(dk);
    const existing = diaryEntries[dk];
    setDiaryDraft(existing?.content || '');
    setDiaryMood(existing?.mood || 'focused');
  };

  const calendarDays = useMemo(() => {
    const first = new Date(calMonth.year, calMonth.month, 1);
    const startWeekday = first.getDay();
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${calMonth.year}-${String(calMonth.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [calMonth]);

  if (!isOpen) return null;

  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <div className="ak-terminal-drawer ak-terminal-right">
      {/* Iconic Arknights Top Bar */}
      <div className="ak-terminal-topbar">
        <button className="ak-back-bar-btn" onClick={onClose}>
          <ArrowLeft size={16} strokeWidth={2.5} />
          <span>返回</span>
          <span className="font-mono ak-back-en">BACK</span>
        </button>
        <div className="ak-terminal-bar-code font-mono">PRTS // MISSIONS</div>
      </div>

      {/* White Arknights Sub-Tab Header */}
      <div className="ak-terminal-header-white" style={{ paddingBottom: 10 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          {(
            [
              ['todo', CheckSquare, '作战任务'],
              ['notes', StickyNote, '战地手记'],
              ['calendar', CalendarDays, '伴学日历'],
            ] as [RightTerminalTab, typeof CheckSquare, string][]
          ).map(([t, Icon, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`ak-subtab-btn ${tab === t ? 'active' : ''}`}
            >
              <Icon size={13} />
              {label}
            </button>
          ))}
        </div>
        <div className="ak-hazard-line" style={{ background: accentColor }} />
      </div>

      {/* Body */}
      <div className="ak-terminal-body">
        {/* ================= TO-DO TAB ================= */}
        {tab === 'todo' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!todoText.trim()) return;
                onAddTodo(todoText.trim(), todoHigh ? 'high' : 'normal');
                setTodoText('');
                setTodoHigh(false);
              }}
              style={{ display: 'flex', gap: 6 }}
            >
              <input
                className="rhodes-input"
                placeholder="输入新的作战待办..."
                value={todoText}
                onChange={(e) => setTodoText(e.target.value)}
                style={{ fontSize: 12.5, padding: '8px 10px' }}
              />
              <button
                type="button"
                className={`icon-btn ${todoHigh ? 'active' : ''}`}
                title="标记紧急优先"
                onClick={() => setTodoHigh((v) => !v)}
              >
                <Flag size={14} color={todoHigh ? '#e53935' : undefined} />
              </button>
              <button type="submit" className="icon-btn" style={{ background: '#f4f6f9', color: '#11141a' }}>
                <Plus size={16} />
              </button>
            </form>

            <div className="font-mono" style={{ fontSize: 10.5, color: '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
              <span>PROGRESS</span>
              <span>
                {completedCount} / {todos.length} CLEARED
              </span>
            </div>

            {todos.length === 0 ? (
              <div style={{ textAlign: 'center', color: '#64748b', fontSize: 12.5, padding: '24px 8px' }}>
                还没有待办任务，写下这轮番茄钟的小目标吧。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {todos.map((item) => (
                  <div
                    key={item.id}
                    className="ak-section-card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      padding: '8px 10px',
                      borderLeft: `3px solid ${
                        item.completed ? '#334155' : item.priority === 'high' ? '#e53935' : accentColor
                      }`,
                    }}
                  >
                    <button
                      onClick={() => onToggleTodo(item.id)}
                      style={{
                        width: 19,
                        height: 19,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        background: item.completed ? accentColor : 'transparent',
                        border: item.completed ? `1px solid ${accentColor}` : '1.5px solid rgba(255,255,255,0.42)',
                        color: '#080c12',
                      }}
                    >
                      {item.completed && <Check size={13} strokeWidth={3} />}
                    </button>
                    <span
                      style={{
                        flex: 1,
                        fontSize: 12.5,
                        lineHeight: 1.4,
                        textDecoration: item.completed ? 'line-through' : 'none',
                        color: item.completed ? '#64748b' : '#f1f5f9',
                        wordBreak: 'break-word',
                      }}
                    >
                      {item.text}
                    </span>
                    <button
                      onClick={() => onDeleteTodo(item.id)}
                      style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: 2 }}
                      title="删除"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= NOTES TAB ================= */}
        {tab === 'notes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, overflowX: 'auto', paddingBottom: 4 }}>
              <button className="ak-inline-btn" onClick={onCreateNote} style={{ flexShrink: 0 }}>
                <Plus size={12} /> 新笔记
              </button>
              {notes.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setSelectedNoteId(n.id)}
                  className={`ak-inline-btn ${activeNote?.id === n.id ? 'active' : ''}`}
                  style={{ flexShrink: 0, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {n.title || '未命名笔记'}
                </button>
              ))}
            </div>

            {activeNote ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="rhodes-input"
                    value={activeNote.title}
                    onChange={(e) => onSaveNote({ ...activeNote, title: e.target.value })}
                    placeholder="笔记标题..."
                    style={{ fontWeight: 700 }}
                  />
                  {notes.length > 1 && (
                    <button className="icon-btn" onClick={() => onDeleteNote(activeNote.id)} title="删除此笔记">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <textarea
                  className="rhodes-textarea"
                  value={activeNote.content}
                  onChange={(e) => onSaveNote({ ...activeNote, content: e.target.value })}
                  placeholder="记录课堂要点、图纸思路或灵感片段..."
                  style={{ flex: 1, minHeight: 260, resize: 'none', lineHeight: 1.65 }}
                />
              </div>
            ) : (
              <div style={{ textAlign: 'center', color: '#64748b', fontSize: 12.5, padding: 24 }}>
                点击「新笔记」创建第一条战地手记。
              </div>
            )}
          </div>
        )}

        {/* ================= CALENDAR & DIARY TAB ================= */}
        {tab === 'calendar' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                onClick={() =>
                  setCalMonth((c) => (c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }))
                }
              >
                <ChevronLeft size={14} />
              </button>
              <strong className="font-mono" style={{ fontSize: 12.5 }}>
                {calMonth.year} / {String(calMonth.month + 1).padStart(2, '0')}
              </strong>
              <button
                className="icon-btn"
                style={{ width: 26, height: 26 }}
                onClick={() =>
                  setCalMonth((c) => (c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }))
                }
              >
                <ChevronRight size={14} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center' }}>
              {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
                <div key={d} style={{ fontSize: 10, color: '#64748b', paddingBottom: 3 }}>
                  {d}
                </div>
              ))}
              {calendarDays.map((dk, idx) => {
                if (!dk) return <div key={`empty-${idx}`} />;
                const rec = focusHistory[dk];
                const hasDiary = Boolean(diaryEntries[dk]?.content?.trim());
                const isSel = dk === selectedDateKey;
                const dayNum = Number(dk.split('-')[2]);

                return (
                  <button
                    key={dk}
                    onClick={() => handleSelectDate(dk)}
                    style={{
                      height: 30,
                      border: isSel ? `1.5px solid ${accentColor}` : '1px solid rgba(255,255,255,0.08)',
                      background: isSel
                        ? '#f4f6f9'
                        : rec && rec.minutes > 0
                        ? `${accentColor}26`
                        : 'rgba(255,255,255,0.03)',
                      color: isSel ? '#11141a' : '#e2e8f0',
                      fontSize: 11.5,
                      fontWeight: isSel ? 700 : 500,
                      cursor: 'pointer',
                      position: 'relative',
                    }}
                  >
                    {dayNum}
                    {hasDiary && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 2,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: 4,
                          height: 4,
                          background: isSel ? '#11141a' : '#f4c430',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="ak-section-card" style={{ borderLeft: `3px solid ${accentColor}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 6 }}>
                <span className="font-mono" style={{ color: accentColor, fontWeight: 700 }}>
                  {selectedDateKey}
                </span>
                <span className="font-mono" style={{ color: '#94a3b8' }}>
                  {focusHistory[selectedDateKey]?.minutes || 0}m · {focusHistory[selectedDateKey]?.pomodoros || 0} 轮
                </span>
              </div>

              <div style={{ display: 'flex', gap: 5, marginBottom: 8 }}>
                {(
                  [
                    ['focused', '专注'],
                    ['calm', '平静'],
                    ['inspired', '灵感'],
                    ['tired', '疲惫'],
                  ] as [DiaryEntry['mood'], string][]
                ).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => setDiaryMood(m)}
                    className={`ak-inline-btn ${diaryMood === m ? 'active' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <textarea
                className="rhodes-textarea"
                rows={4}
                placeholder="写下今天的伴学心得或想对干员说的话..."
                value={diaryDraft}
                onChange={(e) => setDiaryDraft(e.target.value)}
                style={{ fontSize: 12, lineHeight: 1.55 }}
              />
              <button
                className="ak-btn-white"
                style={{ width: '100%', marginTop: 8 }}
                onClick={() => onSaveDiary(selectedDateKey, diaryMood, diaryDraft)}
              >
                保存今日 PRTS 伴学日记
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

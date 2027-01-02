import React, { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CalendarClock,
  Check,
  ChevronLeft,
  Clock,
  Copy,
  List,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  type CalendarEvent,
  type DepartmentId,
  type EventCategory,
  type EventScope,
  type MonthlyRoster,
  type ThemeMode,
} from '../types/roster'
import { THAI_WEEKDAYS_FULL } from '../utils/rosterParser'

export interface EventCategoryMeta {
  id: EventCategory
  label: string
  bg: string
  bgDark: string
  text: string
  textDark: string
  dot: string
  border: string
  borderDark: string
}

export const EVENT_CATEGORIES: EventCategoryMeta[] = [
  {
    id: 'meeting',
    label: 'ประชุม',
    bg: '#F3E8FF',
    bgDark: 'rgba(139, 92, 246, 0.2)',
    text: '#6D28D9',
    textDark: '#C4B5FD',
    dot: '#7C3AED',
    border: '#DDD6FE',
    borderDark: 'rgba(139, 92, 246, 0.38)',
  },
  {
    id: 'training',
    label: 'อบรม',
    bg: '#E0F2FE',
    bgDark: 'rgba(14, 165, 233, 0.2)',
    text: '#0369A1',
    textDark: '#7DD3FC',
    dot: '#0284C7',
    border: '#BAE6FD',
    borderDark: 'rgba(14, 165, 233, 0.38)',
  },
  {
    id: 'activity',
    label: 'กิจกรรม',
    bg: '#D1FAE5',
    bgDark: 'rgba(16, 185, 129, 0.2)',
    text: '#047857',
    textDark: '#6EE7B7',
    dot: '#059669',
    border: '#A7F3D0',
    borderDark: 'rgba(16, 185, 129, 0.38)',
  },
  {
    id: 'important',
    label: 'นัดสำคัญ',
    bg: '#FEF3C7',
    bgDark: 'rgba(245, 158, 11, 0.2)',
    text: '#B45309',
    textDark: '#FCD34D',
    dot: '#D97706',
    border: '#FDE68A',
    borderDark: 'rgba(245, 158, 11, 0.38)',
  },
]

export function getEventCategoryMeta(cat: EventCategory): EventCategoryMeta {
  return EVENT_CATEGORIES.find((c) => c.id === cat) ?? EVENT_CATEGORIES[0]
}

const TIME_PRESETS = ['08:30 - 12:00', '13:30 - 15:30', 'ทั้งวัน'] as const

interface EventSheetProps {
  open: boolean
  roster: MonthlyRoster
  events: CalendarEvent[]
  activeDepartment: DepartmentId
  initialDay: number
  editingEvent?: CalendarEvent | null
  theme: ThemeMode
  createdByName?: string
  onClose: () => void
  onSaveEvent: (event: CalendarEvent) => void
  onDeleteEvent: (eventId: string) => void
}

export const EventSheet: React.FC<EventSheetProps> = ({
  open,
  roster,
  events,
  activeDepartment,
  initialDay,
  editingEvent,
  theme,
  createdByName,
  onClose,
  onSaveEvent,
  onDeleteEvent,
}) => {
  const isDark = theme === 'dark'
  const [tab, setTab] = useState<'form' | 'list'>('form')
  const [day, setDay] = useState<number>(initialDay)
  const [category, setCategory] = useState<EventCategory>('meeting')
  const [title, setTitle] = useState('')
  const [timeRange, setTimeRange] = useState('')
  const [location, setLocation] = useState('')
  const [scope, setScope] = useState<EventScope>(activeDepartment)
  const [note, setNote] = useState('')
  const [activeEditId, setActiveEditId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    if (editingEvent) {
      setTab('form')
      setActiveEditId(editingEvent.id)
      setDay(editingEvent.day)
      setCategory(editingEvent.category)
      setTitle(editingEvent.title)
      setTimeRange(editingEvent.timeRange || '')
      setLocation(editingEvent.location || '')
      setScope(editingEvent.scope)
      setNote(editingEvent.note || '')
    } else {
      setTab('form')
      setActiveEditId(null)
      setDay(Math.min(Math.max(1, initialDay), roster.daysInMonth))
      setCategory('meeting')
      setTitle('')
      setTimeRange('')
      setLocation('')
      setScope(activeDepartment)
      setNote('')
    }
  }, [open, editingEvent, initialDay, activeDepartment, roster.daysInMonth])

  const resetFormForNew = () => {
    setActiveEditId(null)
    setDay(Math.min(Math.max(1, initialDay), roster.daysInMonth))
    setCategory('meeting')
    setTitle('')
    setTimeRange('')
    setLocation('')
    setScope(activeDepartment)
    setNote('')
    setTab('form')
  }

  const startEdit = (ev: CalendarEvent) => {
    setActiveEditId(ev.id)
    setDay(ev.day)
    setCategory(ev.category)
    setTitle(ev.title)
    setTimeRange(ev.timeRange || '')
    setLocation(ev.location || '')
    setScope(ev.scope)
    setNote(ev.note || '')
    setTab('form')
  }

  const handleSubmit = () => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    const dateKey = `${roster.yearAD}-${String(roster.month).padStart(2, '0')}-${String(
      day
    ).padStart(2, '0')}`
    const payload: CalendarEvent = {
      id:
        activeEditId ||
        `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateKey,
      yearAD: roster.yearAD,
      month: roster.month,
      day,
      title: cleanTitle,
      timeRange: timeRange.trim() || undefined,
      location: location.trim() || undefined,
      category,
      scope,
      note: note.trim() || undefined,
      createdBy: createdByName || undefined,
      createdAt: editingEvent?.createdAt || new Date().toISOString(),
    }
    onSaveEvent(payload)
    onClose()
  }

  const handleCopyEvent = async (ev: CalendarEvent) => {
    const meta = getEventCategoryMeta(ev.category)
    const dh = roster.dayHeaders.find((d) => d.day === ev.day)
    const scopeText =
      ev.scope === 'all'
        ? 'ทั้ง 2 แผนก (XRAY & LAB)'
        : ev.scope === 'radiology'
          ? 'แผนก XRAY'
          : 'แผนก LAB'
    const lines = [
      `📅 แจ้ง${meta.label}: ${ev.title}`,
      `วัน${THAI_WEEKDAYS_FULL[dh?.weekdayIndex ?? 0]}ที่ ${ev.day} ${roster.monthName} ${roster.yearBE}`,
      ev.timeRange ? `เวลา: ${ev.timeRange}` : '',
      ev.location ? `สถานที่: ${ev.location}` : '',
      `ผู้เข้าร่วม: ${scopeText}`,
      ev.note ? `หมายเหตุ: ${ev.note}` : '',
    ].filter(Boolean)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedId(ev.id)
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === ev.id ? null : curr))
      }, 2200)
    } catch {
      // ignore clipboard errors
    }
  }

  const selectedDayHeader = roster.dayHeaders.find((d) => d.day === day)
  const canSubmit = title.trim().length > 0

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="ประชุมและอีเวนต์"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }}
            className="w-full max-w-[448px] h-[100dvh] flex flex-col overflow-hidden"
            style={{
              background: 'var(--bg-canvas)',
              boxShadow: '0 0 60px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Sticky Top Header */}
            <header
              className="shrink-0 glass-bar px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3"
              style={{ borderBottom: '1px solid var(--border-hairline)' }}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="กลับ"
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition cursor-pointer"
                    style={{
                      background: 'var(--bg-surface-soft)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="min-w-0">
                    <h2
                      className="text-lg font-bold tracking-tight leading-tight truncate"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      ประชุม / อีเวนต์รายวัน
                    </h2>
                    <p
                      className="text-xs truncate mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {roster.monthName} {roster.yearBE} · บันทึกและแจ้งให้ทุกคนในแผนกเห็น
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิด"
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 active:scale-90 transition cursor-pointer"
                  style={{
                    background: 'var(--bg-surface-soft)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Segmented Tabs */}
              <div
                className="grid grid-cols-2 p-1 rounded-[16px]"
                style={{ background: 'var(--bg-surface-soft)' }}
              >
                {(
                  [
                    {
                      id: 'form',
                      label: activeEditId ? 'แก้ไขรายการ' : 'เพิ่มประชุม / อีเวนต์',
                      icon: activeEditId ? Pencil : Plus,
                    },
                    {
                      id: 'list',
                      label: `รายการเดือนนี้ (${events.length})`,
                      icon: List,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const active = tab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className="relative py-2 px-2.5 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="eventSheetTabPill"
                          transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                          className="absolute inset-0 rounded-[12px]"
                          style={{
                            background: 'var(--bg-surface)',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                          }}
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </header>

            {/* Smooth Scroll Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
              {tab === 'form' ? (
                <>
                  {/* Day Selector */}
                  <section className="surface-card rounded-[22px] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[0.8125rem] font-bold">1. เลือกวันที่</span>
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: 'var(--accent)' }}
                      >
                        วัน{THAI_WEEKDAYS_FULL[selectedDayHeader?.weekdayIndex ?? 0]}ที่ {day}{' '}
                        {roster.monthShort}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {roster.dayHeaders.map((dh) => {
                        const active = dh.day === day
                        return (
                          <button
                            key={dh.day}
                            type="button"
                            onClick={() => setDay(dh.day)}
                            className="min-w-[2.75rem] py-2 px-2 rounded-[14px] flex flex-col items-center shrink-0 cursor-pointer transition active:scale-95 tabular-nums"
                            style={{
                              background: active
                                ? 'var(--accent)'
                                : dh.isWeekend
                                  ? 'var(--weekend-bg)'
                                  : 'var(--bg-surface-soft)',
                              color: active
                                ? '#FFFFFF'
                                : dh.isWeekend
                                  ? 'var(--accent)'
                                  : 'var(--text-primary)',
                            }}
                          >
                            <span className="text-[0.65rem] font-semibold opacity-80">
                              {dh.weekdayShort}
                            </span>
                            <span className="text-sm font-bold leading-tight">
                              {dh.day}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </section>

                  {/* Category Selector */}
                  <section className="surface-card rounded-[22px] p-3.5 space-y-2.5">
                    <span className="text-[0.8125rem] font-bold block">2. ประเภทกิจกรรม</span>
                    <div className="grid grid-cols-2 gap-2">
                      {EVENT_CATEGORIES.map((cat) => {
                        const active = category === cat.id
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCategory(cat.id)}
                            className="py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition active:scale-95"
                            style={{
                              background: active
                                ? isDark
                                  ? cat.bgDark
                                  : cat.bg
                                : 'var(--bg-surface-soft)',
                              color: active
                                ? isDark
                                  ? cat.textDark
                                  : cat.text
                                : 'var(--text-secondary)',
                              border: active
                                ? `1.5px solid ${cat.dot}`
                                : '1px solid transparent',
                            }}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: cat.dot }}
                            />
                            <span>{cat.label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </section>

                  {/* Title, Time, Location, Scope, Note */}
                  <section className="surface-card rounded-[22px] p-3.5 space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-[0.8125rem] font-bold block">
                        3. หัวข้อ / รายละเอียด *
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="เช่น ประชุมประจำเดือนแผนก / ซ้อมแผนอัคคีภัย"
                        className="w-full rounded-[14px] px-3.5 py-3 text-sm outline-none"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                        <Clock className="w-3.5 h-3.5" /> เวลา (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        placeholder="เช่น 13:30 - 15:30"
                        className="w-full rounded-[14px] px-3.5 py-2.5 text-xs outline-none tabular-nums"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      />
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {TIME_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setTimeRange(preset)}
                            className="text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer active:scale-95 transition"
                            style={{
                              background:
                                timeRange === preset
                                  ? 'var(--text-primary)'
                                  : 'var(--bg-surface-soft)',
                              color:
                                timeRange === preset
                                  ? 'var(--bg-surface)'
                                  : 'var(--text-secondary)',
                            }}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                        <MapPin className="w-3.5 h-3.5" /> สถานที่ (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="เช่น ห้องประชุมชั้น 2"
                        className="w-full rounded-[14px] px-3.5 py-2.5 text-xs outline-none"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold block" style={{ color: 'var(--text-secondary)' }}>
                        แสดงให้แผนกไหนเห็น
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'radiology', label: 'เฉพาะ XRAY' },
                            { id: 'medtech', label: 'เฉพาะ LAB' },
                            { id: 'all', label: 'ทั้ง 2 แผนก' },
                          ] as const
                        ).map((opt) => {
                          const active = scope === opt.id
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setScope(opt.id)}
                              className="py-2 px-1.5 rounded-[13px] text-xs font-semibold cursor-pointer transition active:scale-95"
                              style={{
                                background: active
                                  ? 'var(--accent-soft)'
                                  : 'var(--bg-surface-soft)',
                                color: active
                                  ? 'var(--accent)'
                                  : 'var(--text-secondary)',
                                border: active
                                  ? '1.5px solid var(--accent)'
                                  : '1px solid transparent',
                              }}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold block" style={{ color: 'var(--text-secondary)' }}>
                        หมายเหตุเพิ่มเติม (ไม่บังคับ)
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="เช่น แต่งกายชุดสุภาพ / นำรายงานมาด้วย"
                        className="w-full rounded-[14px] px-3.5 py-2.5 text-xs outline-none"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-primary)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      />
                    </div>
                  </section>
                </>
              ) : (
                /* Monthly Events List Tab */
                <div className="space-y-2.5 pb-6">
                  {events.length === 0 ? (
                    <div className="surface-card rounded-[24px] py-12 px-4 text-center space-y-3">
                      <CalendarClock
                        className="w-9 h-9 mx-auto"
                        style={{ color: 'var(--text-tertiary)' }}
                      />
                      <div className="text-sm font-semibold">
                        ยังไม่มีประชุมหรืออีเวนต์ในเดือนนี้
                      </div>
                      <button
                        type="button"
                        onClick={resetFormForNew}
                        className="inline-flex items-center gap-1.5 py-2 px-4 rounded-full text-xs font-bold text-white cursor-pointer active:scale-95 transition"
                        style={{ background: 'var(--accent)' }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        เพิ่มรายการแรก
                      </button>
                    </div>
                  ) : (
                    events.map((ev) => {
                      const meta = getEventCategoryMeta(ev.category)
                      const dh = roster.dayHeaders.find((d) => d.day === ev.day)
                      return (
                        <div
                          key={ev.id}
                          className="surface-card rounded-[22px] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full"
                                style={{
                                  background: isDark ? meta.bgDark : meta.bg,
                                  color: isDark ? meta.textDark : meta.text,
                                }}
                              >
                                {meta.label}
                              </span>
                              <span
                                className="text-xs font-bold tabular-nums"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {dh?.weekdayShort} {ev.day} {roster.monthShort}
                              </span>
                              {ev.scope === 'all' && (
                                <span
                                  className="text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full"
                                  style={{
                                    background: 'var(--bg-surface-soft)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  ทั้ง 2 แผนก
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-[0.9375rem] font-bold leading-snug">
                            {ev.title}
                          </div>

                          {(ev.timeRange || ev.location || ev.note) && (
                            <div
                              className="text-xs space-y-1"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {ev.timeRange && (
                                <div className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5 shrink-0" />
                                  <span>{ev.timeRange}</span>
                                </div>
                              )}
                              {ev.location && (
                                <div className="flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  <span>{ev.location}</span>
                                </div>
                              )}
                              {ev.note && (
                                <div
                                  className="rounded-[10px] px-2.5 py-1.5 mt-1"
                                  style={{ background: 'var(--bg-surface-soft)' }}
                                >
                                  {ev.note}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handleCopyEvent(ev)}
                              className="flex-1 py-2 px-2.5 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition"
                              style={{
                                background: 'var(--bg-surface-soft)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {copiedId === ev.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                                  คัดลอกแล้ว
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  ส่ง LINE
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(ev)}
                              className="py-2 px-3 rounded-[12px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition"
                              style={{
                                background: 'var(--bg-surface-soft)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEvent(ev.id)}
                              className="py-2 px-3 rounded-[12px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition"
                              style={{
                                background: 'rgba(244, 63, 94, 0.12)',
                                color: '#E11D48',
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              ลบ
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>

            {/* Sticky Bottom Submit CTA */}
            {tab === 'form' && (
              <footer
                className="shrink-0 glass-bar px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]"
                style={{ borderTop: '1px solid var(--border-strong)' }}
              >
                <motion.button
                  type="button"
                  disabled={!canSubmit}
                  whileTap={canSubmit ? { scale: 0.98 } : undefined}
                  onClick={handleSubmit}
                  className="w-full py-3.5 rounded-[18px] text-sm font-bold text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, #FF6E51 0%, #F24829 100%)',
                    boxShadow: canSubmit ? '0 8px 20px rgba(242, 72, 41, 0.32)' : 'none',
                  }}
                >
                  {activeEditId ? 'บันทึกการแก้ไข' : 'บันทึกประชุม / อีเวนต์'}
                </motion.button>
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

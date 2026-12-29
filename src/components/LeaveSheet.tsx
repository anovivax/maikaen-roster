import React, { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Info, Trash2, Umbrella, X } from 'lucide-react'
import type { FontScaleMode, MonthlyRoster, ThemeMode } from '../types/roster'
import { THAI_WEEKDAYS, THAI_WEEKDAYS_FULL } from '../utils/rosterParser'
import { ShiftBadge } from './ShiftBadge'

const LEAVE_REASONS = ['ลาพักผ่อน', 'ลากิจ', 'ลาป่วย'] as const

interface LeaveSheetProps {
  open: boolean
  roster: MonthlyRoster
  theme: ThemeMode
  fontScale: FontScaleMode
  defaultStaffId: string | null
  onClose: () => void
  onToggleLeave: (staffId: string, day: number, reason?: string) => void
}

export const LeaveSheet: React.FC<LeaveSheetProps> = ({
  open,
  roster,
  theme,
  fontScale,
  defaultStaffId,
  onClose,
  onToggleLeave,
}) => {
  const isScrollable = fontScale !== 'auto'
  const [selectedStaffId, setSelectedStaffId] = useState<string>('')
  const [leaveReason, setLeaveReason] = useState<string>(LEAVE_REASONS[0])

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
    const initial =
      defaultStaffId && roster.staff.some((s) => s.id === defaultStaffId)
        ? defaultStaffId
        : roster.staff[0]?.id ?? ''
    setSelectedStaffId(initial)
  }, [open, defaultStaffId, roster])

  const member = useMemo(
    () => roster.staff.find((s) => s.id === selectedStaffId) ?? roster.staff[0],
    [roster.staff, selectedStaffId]
  )

  const leaveDaysList = useMemo(() => {
    if (!member) return []
    return roster.dayHeaders
      .filter((dh) => member.days[dh.day]?.hasLeave)
      .map((dh) => {
        const entry = member.days[dh.day]
        const leaveTok = entry?.tokens.find((t) => t.isLeave)
        const hasHiddenMorning = Boolean(entry?.suppressedTokens?.length)
        const remainingOT = entry?.tokens.filter((t) => !t.isLeave && t.isOT) ?? []
        return {
          dh,
          reason: leaveTok?.leaveReason || 'ลาหยุด',
          hasHiddenMorning,
          remainingOT,
        }
      })
  }, [member, roster.dayHeaders])

  const leadingBlanks = Array.from({ length: roster.firstDayOfWeek }, (_, i) => i)

  return (
    <AnimatePresence>
      {open && member && (
        <div
          className="fixed inset-0 z-50 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="จัดการวันลา"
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
                      จัดการวันลา
                    </h2>
                    <p
                      className="text-xs leading-snug mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {roster.monthName} {roster.yearBE} · วันที่มีลาจะไม่แสดงเวรเช้าปกติ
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

              {/* Staff Selector Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {roster.staff.map((s) => {
                  const active = s.id === member.id
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedStaffId(s.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition active:scale-95"
                      style={{
                        background: active ? 'var(--text-primary)' : 'var(--bg-surface-soft)',
                        color: active ? 'var(--bg-surface)' : 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: s.avatarColor }}
                      />
                      <span>{s.shortName}</span>
                      {s.leaveDays > 0 && (
                        <span
                          className="text-[0.6875rem] font-bold px-1.5 py-[1px] rounded-full tabular-nums"
                          style={{
                            background: 'rgba(244, 63, 94, 0.2)',
                            color: theme === 'dark' ? '#FDA4AF' : '#E11D48',
                          }}
                        >
                          {s.leaveDays}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </header>

            {/* Smooth Single Scroll Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
              {/* Info Banner */}
              <div
                className="rounded-[16px] px-3.5 py-2.5 flex items-start gap-2 text-xs"
                style={{
                  background: 'rgba(244, 63, 94, 0.1)',
                  color: theme === 'dark' ? '#FDA4AF' : '#BE123C',
                  border: '1px solid rgba(244, 63, 94, 0.22)',
                }}
              >
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  แตะวันที่ในปฏิทินเพื่อ<strong>เพิ่มหรือยกเลิกวันลา</strong> · วันที่มีลาจะขึ้น <strong>ล</strong> และซ่อนเวรเช้าปกติอัตโนมัติ (ยกเลิกแล้วเวรเช้าจะกลับมา)
                </span>
              </div>

              {/* Leave Reason Selector */}
              <div className="space-y-1.5">
                <div
                  className="text-xs font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  ประเภทการลา (ใช้เมื่อแตะเพิ่มวันลาใหม่)
                </div>
                <div className="flex items-center gap-2">
                  {LEAVE_REASONS.map((r) => {
                    const active = leaveReason === r
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setLeaveReason(r)}
                        className="flex-1 py-2 px-2.5 rounded-[14px] text-xs font-semibold cursor-pointer transition active:scale-95"
                        style={{
                          background: active ? '#F43F5E' : 'var(--bg-surface)',
                          color: active ? '#FFFFFF' : 'var(--text-secondary)',
                          border: active
                            ? '1px solid #F43F5E'
                            : '1px solid var(--border-hairline)',
                        }}
                      >
                        {r}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Full Monthly Interactive Leave Grid (scrolls horizontally only on large / extra-large) */}
              <div
                className={`surface-card rounded-[24px] ${
                  isScrollable ? 'px-3 py-3.5' : 'px-2 py-3'
                }`}
              >
                <div
                  className={
                    isScrollable
                      ? 'overflow-x-auto overscroll-x-contain -mx-2 px-2 pb-1'
                      : 'w-full'
                  }
                >
                  <div className={isScrollable ? 'min-w-[26rem]' : 'w-full'}>
                    <div
                      className={`grid grid-cols-7 mb-2 ${
                        isScrollable ? 'gap-1' : 'gap-0.5'
                      }`}
                    >
                      {THAI_WEEKDAYS.map((wd, idx) => (
                        <div
                          key={wd}
                          className="text-center text-xs font-semibold py-1"
                          style={{
                            color: idx === 0 || idx === 6 ? 'var(--accent)' : 'var(--text-tertiary)',
                          }}
                        >
                          {wd}
                        </div>
                      ))}
                    </div>

                    <div className={`grid grid-cols-7 ${isScrollable ? 'gap-1' : 'gap-0.5'}`}>
                      {leadingBlanks.map((b) => (
                        <div
                          key={`blank-${b}`}
                          className={isScrollable ? 'min-h-[4.25rem]' : 'min-h-[3.75rem]'}
                        />
                      ))}

                      {roster.dayHeaders.map((dh) => {
                        const entry = member.days[dh.day]
                        const hasLeave = Boolean(entry?.hasLeave)
                        const tokens = entry?.tokens ?? []
                        return (
                          <motion.button
                            key={dh.day}
                            type="button"
                            whileTap={{ scale: 0.9 }}
                            onClick={() => onToggleLeave(member.id, dh.day, leaveReason)}
                            className={`rounded-[13px] flex flex-col items-center justify-start gap-1 cursor-pointer transition-colors ${
                              isScrollable ? 'min-h-[4.25rem] p-1' : 'min-h-[3.75rem] p-0.5'
                            }`}
                            style={{
                              background: hasLeave
                                ? theme === 'dark'
                                  ? 'rgba(244, 63, 94, 0.22)'
                                  : '#FFF1F2'
                                : dh.isWeekend
                                  ? 'var(--weekend-bg)'
                                  : 'var(--bg-surface-soft)',
                              border: hasLeave
                                ? '1.5px solid #F43F5E'
                                : '1px solid transparent',
                            }}
                          >
                            <span
                              className="text-xs font-bold tabular-nums leading-none mt-0.5"
                              style={{
                                color: hasLeave
                                  ? theme === 'dark'
                                    ? '#FDA4AF'
                                    : '#BE123C'
                                  : dh.isWeekend
                                    ? 'var(--accent)'
                                    : 'var(--text-primary)',
                              }}
                            >
                              {dh.day}
                            </span>

                            <div className="w-full flex flex-col items-center gap-[2px]">
                              {tokens.slice(0, 2).map((tok, i) => (
                                <ShiftBadge
                                  key={`${tok.code}-${i}`}
                                  code={tok.code}
                                  isLeave={tok.isLeave}
                                  isOT={tok.isOT}
                                  theme={theme}
                                  size="xs"
                                  className="w-full max-w-full"
                                />
                              ))}
                            </div>
                          </motion.button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {isScrollable && (
                  <div
                    className="text-center text-[0.6875rem] mt-1.5 font-medium"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    ← เลื่อนซ้าย-ขวาดูได้ →
                  </div>
                )}
              </div>

              {/* Current Leave Summary List */}
              <section className="space-y-2 pb-4">
                <div className="flex items-center justify-between">
                  <h3
                    className="text-sm font-bold flex items-center gap-1.5"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Umbrella className="w-4 h-4 text-rose-500" />
                    รายการวันลาของ {member.shortName} ({leaveDaysList.length} วัน)
                  </h3>
                </div>

                {leaveDaysList.length > 0 ? (
                  <div className="space-y-2">
                    {leaveDaysList.map(({ dh, reason, hasHiddenMorning, remainingOT }) => (
                      <div
                        key={dh.day}
                        className="surface-card rounded-[18px] px-3.5 py-3 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <ShiftBadge code="ล" isLeave theme={theme} size="xs" />
                            <span className="text-sm font-bold tabular-nums">
                              วัน{THAI_WEEKDAYS_FULL[dh.weekdayIndex]}ที่ {dh.day}{' '}
                              {roster.monthShort}
                            </span>
                          </div>
                          <div
                            className="text-xs mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <span>{reason}</span>
                            {hasHiddenMorning && <span>· ซ่อนเวรเช้าปกติ</span>}
                            {remainingOT.length > 0 && (
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                                · ยังมี OT ({remainingOT.map((t) => t.code).join(', ')})
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleLeave(member.id, dh.day)}
                          className="py-1.5 px-2.5 rounded-[12px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition shrink-0"
                          style={{
                            background: 'rgba(244, 63, 94, 0.12)',
                            color: '#E11D48',
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                          ยกเลิกลา
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="surface-card rounded-[18px] py-6 px-4 text-center text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    ยังไม่มีวันลาของ {member.shortName} ในเดือนนี้
                  </div>
                )}
              </section>
            </div>

            {/* Sticky Bottom Done Button */}
            <footer
              className="shrink-0 glass-bar px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]"
              style={{ borderTop: '1px solid var(--border-strong)' }}
            >
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3.5 rounded-[18px] text-sm font-bold cursor-pointer active:scale-[0.98] transition"
                style={{
                  background: 'var(--text-primary)',
                  color: 'var(--bg-surface)',
                }}
              >
                เสร็จสิ้น
              </button>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

import React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeftRight,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  Clock,
  CalendarOff,
  Maximize2,
  Umbrella,
} from 'lucide-react'
import type {
  CalendarEvent,
  FontScaleMode,
  MonthlyRoster,
  StaffMember,
  ThemeMode,
} from '../types/roster'
import {
  THAI_WEEKDAYS,
  THAI_WEEKDAYS_FULL,
  getShiftStyle,
  isTokenSwappable,
} from '../utils/rosterParser'
import { getEventCategoryMeta } from './EventSheet'
import { ShiftBadge } from './ShiftBadge'
import type { SwapPrefill } from './SwapSheet'

interface CalendarViewProps {
  roster: MonthlyRoster
  events: CalendarEvent[]
  selectedStaffId: string | null
  selectedDay: number
  todayDay: number | null
  theme: ThemeMode
  fontScale: FontScaleMode
  onSelectDay: (day: number) => void
  onOpenDayDetail: (day: number) => void
  onRequestSwap?: (prefill: SwapPrefill) => void
  onOpenLeaveManager?: () => void
  onOpenAddEvent?: (day: number) => void
  onEditEvent?: (event: CalendarEvent) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  roster,
  events,
  selectedStaffId,
  selectedDay,
  todayDay,
  theme,
  fontScale,
  onSelectDay,
  onOpenDayDetail,
  onRequestSwap,
  onOpenLeaveManager,
  onOpenAddEvent,
  onEditEvent,
}) => {
  const isScrollable = fontScale !== 'auto'
  const isDark = theme === 'dark'
  const eventsByDay = new Map<number, CalendarEvent[]>()
  for (const ev of events) {
    const list = eventsByDay.get(ev.day) ?? []
    list.push(ev)
    eventsByDay.set(ev.day, list)
  }
  const selectedDayEvents = eventsByDay.get(selectedDay) ?? []
  const selectedStaff: StaffMember | undefined = selectedStaffId
    ? roster.staff.find((s) => s.id === selectedStaffId)
    : undefined

  // Build leading empty cells for the calendar grid (Sunday = 0 ... Saturday = 6)
  const leadingBlanks = Array.from({ length: roster.firstDayOfWeek }, (_, i) => i)

  const selectedDayHeader = roster.dayHeaders.find((d) => d.day === selectedDay)
  const activeDayEntries = roster.staff
    .filter((s) => !selectedStaffId || s.id === selectedStaffId)
    .map((member) => ({
      member,
      entry: member.days[selectedDay],
    }))

  const workingToday = activeDayEntries.filter((x) => x.entry && !x.entry.isOff)
  const offToday = activeDayEntries.filter((x) => !x.entry || x.entry.isOff)

  return (
    <div className="space-y-3.5">
      {/* Personal Quick Stats Pill when filtering 1 staff member */}
      {selectedStaff && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-card rounded-[22px] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: selectedStaff.avatarColor }}
            >
              {selectedStaff.initials}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{selectedStaff.name}</div>
              <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                {selectedStaff.role}
              </div>
            </div>
          </div>
          <div className="text-right shrink-0 tabular-nums">
            <div className="text-[0.9375rem] font-bold" style={{ color: 'var(--accent)' }}>
              {selectedStaff.totalShifts} เวร
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              ปกติ {selectedStaff.normalShifts} · OT {selectedStaff.otShifts}
              {selectedStaff.leaveDays > 0 ? ` · ลา ${selectedStaff.leaveDays}` : ''}
            </div>
          </div>
        </motion.div>
      )}

      {/* Monthly Calendar Card (Amie 2494043873 + Timepage 2069188930) */}
      <div
        className={`surface-card rounded-[26px] ${
          isScrollable ? 'px-3 py-3.5' : 'px-2 py-3'
        }`}
      >
        {/* Only scroll horizontally on large / extra-large font modes */}
        <div
          className={
            isScrollable ? 'overflow-x-auto overscroll-x-contain -mx-2 px-2 pb-1' : 'w-full'
          }
        >
          <div className={isScrollable ? 'min-w-[26rem]' : 'w-full'}>
            {/* Weekday Header Row */}
            <div
              className={`grid grid-cols-7 mb-2 ${isScrollable ? 'gap-1' : 'gap-0.5'}`}
            >
              {THAI_WEEKDAYS.map((wd, idx) => {
                const isWeekend = idx === 0 || idx === 6
                return (
                  <div
                    key={wd}
                    className="text-center text-xs font-semibold py-1"
                    style={{
                      color: isWeekend ? 'var(--accent)' : 'var(--text-tertiary)',
                    }}
                  >
                    {wd}
                  </div>
                )
              })}
            </div>

            {/* Days Grid */}
            <div className={`grid grid-cols-7 ${isScrollable ? 'gap-1' : 'gap-0.5'}`}>
              {leadingBlanks.map((b) => (
                <div
                  key={`blank-${b}`}
                  className={isScrollable ? 'min-h-[4.75rem]' : 'min-h-[4.25rem]'}
                />
              ))}

              {roster.dayHeaders.map((dh) => {
                const isSelected = dh.day === selectedDay
                const isToday = todayDay === dh.day

                // Determine cell visual data
                const memberEntry = selectedStaff ? selectedStaff.days[dh.day] : undefined
                const staffWorkingThisDay = roster.staff.filter(
                  (s) => s.days[dh.day] && !s.days[dh.day].isOff
                )
                const hasAnyLeave = selectedStaff
                  ? Boolean(memberEntry?.hasLeave)
                  : staffWorkingThisDay.some((s) => s.days[dh.day]?.hasLeave)
                const dayEvents = eventsByDay.get(dh.day) ?? []
                const firstEventMeta =
                  dayEvents.length > 0 ? getEventCategoryMeta(dayEvents[0].category) : null

                return (
                  <motion.button
                    key={dh.day}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onSelectDay(dh.day)}
                    onDoubleClick={() => onOpenDayDetail(dh.day)}
                    className={`relative rounded-[14px] flex flex-col items-center justify-start transition-colors cursor-pointer select-none ${
                      isScrollable ? 'min-h-[4.75rem] p-1' : 'min-h-[4.25rem] p-0.5'
                    }`}
                    style={{
                      background: isSelected
                        ? 'var(--accent-soft)'
                        : dh.isWeekend
                          ? 'var(--weekend-bg)'
                          : 'transparent',
                      border: isSelected
                        ? '1.5px solid var(--accent)'
                        : isToday
                          ? '1.5px solid var(--border-strong)'
                          : '1px solid transparent',
                    }}
                  >
                    {/* Day Number + Today Dot */}
                    <div className="w-full flex items-center justify-center relative mb-1">
                      <span
                        className={`min-w-[1.5rem] h-[1.5rem] px-0.5 rounded-full flex items-center justify-center text-[0.8125rem] tabular-nums ${
                          isToday
                            ? 'font-bold text-white'
                            : isSelected
                              ? 'font-bold'
                              : 'font-semibold'
                        }`}
                        style={
                          isToday
                            ? { background: 'var(--accent)', color: '#FFFFFF' }
                            : {
                                color: isSelected
                                  ? 'var(--accent)'
                                  : dh.isWeekend
                                    ? 'var(--accent)'
                                    : 'var(--text-primary)',
                              }
                        }
                      >
                        {dh.day}
                      </span>
                      {firstEventMeta && (
                        <span
                          className="absolute left-0.5 top-0.5 w-2 h-2 rounded-full ring-1 ring-white dark:ring-black/40"
                          style={{ background: firstEventMeta.dot }}
                          title={`มี ${dayEvents.length} ประชุม/อีเวนต์`}
                        />
                      )}
                      {hasAnyLeave && !selectedStaff && (
                        <span
                          className="absolute right-0.5 top-0.5 w-1.5 h-1.5 rounded-full"
                          style={{ background: '#F43F5E' }}
                          title="มีวันลา"
                        />
                      )}
                    </div>

                    {/* Single-Staff View: show actual shift badges */}
                    {selectedStaff ? (
                      <div className="w-full flex flex-col items-center gap-[3px]">
                        {memberEntry && !memberEntry.isOff ? (
                          memberEntry.tokens.slice(0, 2).map((tok, i) => (
                            <ShiftBadge
                              key={`${tok.code}-${i}`}
                              code={tok.code}
                              isLeave={tok.isLeave}
                              isOT={tok.isOT}
                              isSwapped={tok.isSwapped}
                              theme={theme}
                              size="xs"
                              className="w-full max-w-full"
                            />
                          ))
                        ) : (
                          <span
                            className="text-[0.625rem] mt-1.5 font-medium"
                            style={{ color: 'var(--text-tertiary)', opacity: 0.45 }}
                          >
                            หยุด
                          </span>
                        )}
                      </div>
                    ) : (
                      /* All-Staff View: crisp color dots & micro pill count */
                      <div className="w-full flex flex-col items-center gap-1 mt-0.5">
                        <div className="flex flex-wrap items-center justify-center gap-[3px] px-0.5">
                          {roster.staff.map((m) => {
                            const entry = m.days[dh.day]
                            if (!entry || entry.isOff) {
                              return (
                                <span
                                  key={m.id}
                                  className="w-[6px] h-[6px] rounded-full opacity-20"
                                  style={{ backgroundColor: 'var(--text-tertiary)' }}
                                />
                              )
                            }
                            const primaryTok = entry.tokens[0]
                            const st = getShiftStyle(
                              primaryTok.code,
                              primaryTok.isLeave,
                              primaryTok.isOT
                            )
                            return (
                              <span
                                key={m.id}
                                className="w-[7px] h-[7px] rounded-full ring-1 ring-black/5"
                                style={{ backgroundColor: st.dot }}
                              />
                            )
                          })}
                        </div>
                        {staffWorkingThisDay.length > 0 && (
                          <span
                            className="text-[0.625rem] font-semibold tabular-nums px-1 py-[1px] rounded-full whitespace-nowrap leading-tight"
                            style={{
                              background: 'var(--bg-surface-soft)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {staffWorkingThisDay.length} คน
                          </span>
                        )}
                      </div>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Swipe hint only when horizontal scrolling is enabled */}
        {isScrollable && (
          <div
            className="text-center text-[0.6875rem] mt-1.5 font-medium"
            style={{ color: 'var(--text-tertiary)' }}
          >
            ← เลื่อนซ้าย-ขวาดูได้ →
          </div>
        )}

        {/* Dynamic Shift Color Legend Strip (adapts to any department) */}
        <div
          className="mt-3 pt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[0.7rem]"
          style={{
            borderTop: '1px solid var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {roster.legend.length > 0
            ? roster.legend.map((item) => {
                const st = getShiftStyle(item.code, false, item.isOT)
                return (
                  <span key={item.code} className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.dot }}
                    />
                    <span>
                      {item.code}
                      {!item.isOT ? ' (ปกติ)' : ''}
                    </span>
                  </span>
                )
              })
            : roster.shiftColumns.map((code) => {
                const st = getShiftStyle(code, false)
                return (
                  <span key={code} className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.dot }}
                    />
                    <span>{code}</span>
                  </span>
                )
              })}
          {roster.staff.some((s) => s.leaveDays > 0) && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#F43F5E] shrink-0" />
              <span>ลา [ล]</span>
            </span>
          )}
          {events.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#7C3AED] shrink-0" />
              <span>ประชุม/อีเวนต์</span>
            </span>
          )}
          <div className="w-full flex items-center justify-end gap-1.5 pt-1.5">
            {onOpenAddEvent && (
              <button
                type="button"
                onClick={() => onOpenAddEvent(selectedDay)}
                className="inline-flex items-center gap-1 text-[0.7rem] font-semibold px-2.5 py-1 rounded-full cursor-pointer active:scale-95 transition"
                style={{
                  background: isDark ? 'rgba(139, 92, 246, 0.2)' : '#F3E8FF',
                  color: isDark ? '#C4B5FD' : '#6D28D9',
                }}
              >
                <CalendarClock className="w-3 h-3" />
                <span>+ ประชุม</span>
              </button>
            )}
            {onOpenLeaveManager && (
              <button
                type="button"
                onClick={onOpenLeaveManager}
                className="inline-flex items-center gap-1 text-[0.7rem] font-semibold px-2.5 py-1 rounded-full cursor-pointer active:scale-95 transition"
                style={{
                  background: 'rgba(244, 63, 94, 0.12)',
                  color: theme === 'dark' ? '#FDA4AF' : '#BE123C',
                }}
              >
                <Umbrella className="w-3 h-3" />
                <span>เพิ่มวันลา</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inline Selected Day Spotlight Card (Timepage 1815092257) */}
      <motion.div
        key={`${roster.id}-${selectedDay}-${selectedStaffId ?? 'all'}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="surface-card rounded-[26px] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold tracking-tight tabular-nums">
                วัน{THAI_WEEKDAYS_FULL[selectedDayHeader?.weekdayIndex ?? 0]}ที่ {selectedDay}{' '}
                {roster.monthShort} {roster.yearBE}
              </h3>
              {todayDay === selectedDay && (
                <span
                  className="text-[0.6875rem] font-bold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  วันนี้
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              ปฏิบัติงาน {workingToday.length} คน
              {offToday.length > 0 ? ` · พักเวร ${offToday.length} คน` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={selectedDay <= 1}
              onClick={() => onSelectDay(Math.max(1, selectedDay - 1))}
              aria-label="วันก่อนหน้า"
              className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 active:scale-90 transition cursor-pointer"
              style={{ background: 'var(--bg-surface-soft)', color: 'var(--text-primary)' }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={selectedDay >= roster.daysInMonth}
              onClick={() => onSelectDay(Math.min(roster.daysInMonth, selectedDay + 1))}
              aria-label="วันถัดไป"
              className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 active:scale-90 transition cursor-pointer"
              style={{ background: 'var(--bg-surface-soft)', color: 'var(--text-primary)' }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenDayDetail(selectedDay)}
              aria-label="เปิดรายละเอียดเต็ม"
              className="w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition cursor-pointer"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Selected Day Meetings / Events */}
        {selectedDayEvents.length > 0 && (
          <div className="space-y-1.5 mb-3">
            {selectedDayEvents.map((ev) => {
              const meta = getEventCategoryMeta(ev.category)
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => (onEditEvent ? onEditEvent(ev) : onOpenDayDetail(selectedDay))}
                  className="w-full text-left rounded-[16px] px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer active:scale-[0.99] transition"
                  style={{
                    background: isDark ? meta.bgDark : meta.bg,
                    border: `1px solid ${isDark ? meta.borderDark : meta.border}`,
                  }}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="text-[0.6875rem] font-bold"
                        style={{ color: isDark ? meta.textDark : meta.text }}
                      >
                        {meta.label}
                      </span>
                      {ev.scope === 'all' && (
                        <span
                          className="text-[0.65rem] font-semibold px-1.5 py-[1px] rounded-full"
                          style={{
                            background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.75)',
                            color: isDark ? meta.textDark : meta.text,
                          }}
                        >
                          ทั้ง 2 แผนก
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[0.8125rem] font-bold leading-snug"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {ev.title}
                    </div>
                    {(ev.timeRange || ev.location) && (
                      <div
                        className="text-[0.7rem] flex flex-wrap items-center gap-x-2.5 gap-y-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {ev.timeRange && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3 h-3" /> {ev.timeRange}
                          </span>
                        )}
                        {ev.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {ev.location}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Active Duty List */}
        {workingToday.length > 0 ? (
          <div className="space-y-2">
            {workingToday.map(({ member, entry }) => (
              <div
                key={member.id}
                onClick={() => onOpenDayDetail(selectedDay)}
                className="rounded-[18px] p-3 flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                style={{ background: 'var(--bg-surface-soft)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ backgroundColor: member.avatarColor }}
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{member.name}</div>
                    <div
                      className="text-xs flex items-center gap-1 mt-0.5 truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>
                        {entry.tokens
                          .map((t) => (t.isLeave ? 'ลาหยุด' : t.timeRange || t.code))
                          .filter((v, idx, arr) => arr.indexOf(v) === idx)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                  {entry.tokens.map((tok, idx) => (
                    <ShiftBadge
                      key={`${tok.code}-${idx}`}
                      code={tok.code}
                      isLeave={tok.isLeave}
                      isOT={tok.isOT}
                      isSwapped={tok.isSwapped}
                      theme={theme}
                      size="sm"
                    />
                  ))}
                  {onRequestSwap &&
                    (() => {
                      const firstOT = entry.tokens.find((t) => isTokenSwappable(t))
                      if (!firstOT) return null
                      return (
                        <button
                          type="button"
                          aria-label={`แลกเวร OT ของ ${member.shortName}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            onRequestSwap({
                              staffId: member.id,
                              day: selectedDay,
                              tokenCode: firstOT.code,
                            })
                          }}
                          className="w-7 h-7 rounded-full flex items-center justify-center ml-0.5 transition active:scale-90 cursor-pointer"
                          style={{
                            background: 'var(--bg-surface)',
                            color: 'var(--accent)',
                            border: '1px solid var(--border-hairline)',
                          }}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </button>
                      )
                    })()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="rounded-[18px] py-6 px-4 text-center flex flex-col items-center gap-1.5"
            style={{ background: 'var(--bg-surface-soft)' }}
          >
            <CalendarOff className="w-6 h-6" style={{ color: 'var(--text-tertiary)' }} />
            <div className="text-sm font-semibold">ไม่มีตารางขึ้นเวรในวันนี้</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              พักผ่อนให้เต็มที่ครับ
            </div>
          </div>
        )}

        {/* Off-duty strip */}
        {offToday.length > 0 && workingToday.length > 0 && (
          <div className="mt-2.5 pt-2.5 flex items-center justify-between gap-2 text-xs" style={{ borderTop: '1px solid var(--border-hairline)', color: 'var(--text-tertiary)' }}>
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> พักเวร:
            </span>
            <span className="truncate font-medium">
              {offToday.map((x) => x.member.shortName).join(', ')}
            </span>
          </div>
        )}
      </motion.div>
    </div>
  )
}

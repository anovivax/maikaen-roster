import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarClock,
  Clock,
  Flame,
  MapPin,
  Umbrella,
  Sun,
  Sparkles,
} from 'lucide-react'
import type { CalendarEvent, MonthlyRoster, ThemeMode } from '../types/roster'
import { THAI_WEEKDAYS_FULL } from '../utils/rosterParser'
import { getEventCategoryMeta } from './EventSheet'
import { ShiftBadge } from './ShiftBadge'

interface TimelineViewProps {
  roster: MonthlyRoster
  events: CalendarEvent[]
  selectedStaffId: string | null
  todayDay: number | null
  theme: ThemeMode
  onOpenDayDetail: (day: number) => void
}

type TimelineFilter = 'all' | 'events' | 'ot' | 'leave' | 'weekend'

export const TimelineView: React.FC<TimelineViewProps> = ({
  roster,
  events,
  selectedStaffId,
  todayDay,
  theme,
  onOpenDayDetail,
}) => {
  const isDark = theme === 'dark'
  const [filter, setFilter] = useState<TimelineFilter>('all')

  const scopedStaff = useMemo(
    () =>
      selectedStaffId
        ? roster.staff.filter((s) => s.id === selectedStaffId)
        : roster.staff,
    [roster.staff, selectedStaffId]
  )

  const eventsByDay = useMemo(() => {
    const map = new Map<number, CalendarEvent[]>()
    for (const ev of events) {
      const list = map.get(ev.day) ?? []
      list.push(ev)
      map.set(ev.day, list)
    }
    return map
  }, [events])

  const days = useMemo(() => {
    return roster.dayHeaders
      .map((dh) => {
        const items = scopedStaff
          .map((member) => ({ member, entry: member.days[dh.day] }))
          .filter((x) => x.entry && !x.entry.isOff)

        const dayEvents = eventsByDay.get(dh.day) ?? []
        const hasOT = items.some((x) => x.entry.hasOT)
        const hasLeave = items.some((x) => x.entry.hasLeave)
        return { dh, items, dayEvents, hasOT, hasLeave }
      })
      .filter((row) => {
        if (filter === 'events') return row.dayEvents.length > 0
        if (filter === 'ot') return row.hasOT
        if (filter === 'leave') return row.hasLeave
        if (filter === 'weekend') return row.dh.isWeekend
        return true
      })
  }, [roster.dayHeaders, scopedStaff, eventsByDay, filter])

  const scrollToToday = () => {
    if (!todayDay) return
    const el = document.getElementById(`timeline-day-${todayDay}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <div className="space-y-3">
      {/* Filter Pills Row (Timepage style) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(
          [
            { id: 'all', label: 'ทุกวัน', icon: Sun },
            { id: 'events', label: `ประชุม${events.length > 0 ? ` (${events.length})` : ''}`, icon: CalendarClock },
            { id: 'ot', label: 'มี OT', icon: Flame },
            { id: 'leave', label: 'มีวันลา', icon: Umbrella },
            { id: 'weekend', label: 'ส-อา', icon: Sparkles },
          ] as const
        ).map((f) => {
          const Icon = f.icon
          const active = filter === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
              style={{
                background: active ? 'var(--text-primary)' : 'var(--bg-surface)',
                color: active ? 'var(--bg-surface)' : 'var(--text-secondary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              {f.label}
            </button>
          )
        })}

        {todayDay && filter === 'all' && (
          <button
            type="button"
            onClick={scrollToToday}
            className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap active:scale-95 cursor-pointer"
            style={{
              background: 'var(--accent-soft)',
              color: 'var(--accent)',
            }}
          >
            ไปวันนี้ ({todayDay})
          </button>
        )}
      </div>

      {/* Stacked Vertical Day Cards */}
      <div className="space-y-2.5">
        {days.length === 0 ? (
          <div className="surface-card rounded-[24px] p-8 text-center">
            <div className="text-sm font-semibold">ไม่พบวันที่ตรงกับตัวกรอง</div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              ลองเปลี่ยนตัวกรองด้านบนเพื่อดูวันอื่นในเดือนนี้
            </div>
          </div>
        ) : (
          days.map(({ dh, items, dayEvents, hasOT }) => {
            const isToday = todayDay === dh.day
            return (
              <motion.div
                key={dh.day}
                id={`timeline-day-${dh.day}`}
                whileTap={{ scale: 0.985 }}
                onClick={() => onOpenDayDetail(dh.day)}
                className="surface-card rounded-[22px] p-3 flex items-stretch gap-3 cursor-pointer"
                style={
                  isToday
                    ? { borderColor: 'var(--accent)', borderWidth: '1.5px' }
                    : undefined
                }
              >
                {/* Left Date Rail */}
                <div
                  className="min-w-[3.5rem] px-1.5 shrink-0 rounded-[16px] flex flex-col items-center justify-center py-2 tabular-nums"
                  style={{
                    background: isToday
                      ? 'var(--accent)'
                      : dh.isWeekend
                        ? 'var(--weekend-bg)'
                        : 'var(--bg-surface-soft)',
                    color: isToday
                      ? '#FFFFFF'
                      : dh.isWeekend
                        ? 'var(--accent)'
                        : 'var(--text-primary)',
                  }}
                >
                  <span className="text-[0.6875rem] font-semibold opacity-85">
                    {dh.weekdayShort}
                  </span>
                  <span className="text-xl font-bold leading-tight">{dh.day}</span>
                </div>

                {/* Right Duty Content */}
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className="text-xs font-semibold truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      วัน{THAI_WEEKDAYS_FULL[dh.weekdayIndex]}
                      {isToday ? ' · วันนี้' : ''}
                    </span>
                    {hasOT && (
                      <span
                        className="text-[0.6875rem] font-bold px-1.5 py-0.5 rounded-md"
                        style={{
                          background: 'rgba(245, 158, 11, 0.14)',
                          color: theme === 'dark' ? '#FCD34D' : '#B45309',
                        }}
                      >
                        OT
                      </span>
                    )}
                  </div>

                  {dayEvents.length > 0 && (
                    <div className="space-y-1 mb-1.5">
                      {dayEvents.map((ev) => {
                        const meta = getEventCategoryMeta(ev.category)
                        return (
                          <div
                            key={ev.id}
                            className="rounded-[10px] px-2 py-1 text-xs flex flex-wrap items-center gap-x-1.5 gap-y-0.5"
                            style={{
                              background: isDark ? meta.bgDark : meta.bg,
                              color: isDark ? meta.textDark : meta.text,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.dot }}
                            />
                            <span className="font-bold">{ev.title}</span>
                            {ev.timeRange && (
                              <span className="opacity-85 text-[0.6875rem] tabular-nums">
                                ({ev.timeRange})
                              </span>
                            )}
                            {ev.location && (
                              <span className="inline-flex items-center gap-0.5 opacity-85 text-[0.6875rem]">
                                <MapPin className="w-2.5 h-2.5" /> {ev.location}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {items.length > 0 ? (
                    <div className="space-y-1.5">
                      {items.map(({ member, entry }) => (
                        <div
                          key={member.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: member.avatarColor }}
                            />
                            <span className="text-sm font-semibold truncate">
                              {member.shortName}
                            </span>
                            {selectedStaffId && (
                              <span
                                className="text-xs inline-flex items-center gap-0.5 truncate"
                                style={{ color: 'var(--text-tertiary)' }}
                              >
                                <Clock className="w-2.5 h-2.5 shrink-0" />
                                {entry.tokens
                                  .map((t) => t.timeRange)
                                  .filter(Boolean)
                                  .filter((v, i, arr) => arr.indexOf(v) === i)
                                  .join(', ')}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {entry.tokens.map((tok, i) => (
                              <ShiftBadge
                                key={`${tok.code}-${i}`}
                                code={tok.code}
                                isLeave={tok.isLeave}
                                isOT={tok.isOT}
                                isSwapped={tok.isSwapped}
                                theme={theme}
                                size="xs"
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      className="text-xs font-medium py-1"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      พักเวร / ไม่มีเวรปฏิบัติงาน
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })
        )}
      </div>
    </div>
  )
}

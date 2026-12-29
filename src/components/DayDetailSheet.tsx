import React from 'react'
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  CalendarOff,
  Lock,
  Sparkles,
  Umbrella,
} from 'lucide-react'
import type { MonthlyRoster, ThemeMode } from '../types/roster'
import { THAI_WEEKDAYS_FULL, isTokenSwappable } from '../utils/rosterParser'
import { BottomSheet } from './BottomSheet'
import { ShiftBadge } from './ShiftBadge'
import type { SwapPrefill } from './SwapSheet'

interface DayDetailSheetProps {
  open: boolean
  roster: MonthlyRoster
  day: number | null
  todayDay: number | null
  theme: ThemeMode
  onClose: () => void
  onChangeDay: (day: number) => void
  onRequestSwap: (prefill: SwapPrefill) => void
  onToggleLeave: (staffId: string, day: number, reason?: string) => void
}

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  open,
  roster,
  day,
  todayDay,
  theme,
  onClose,
  onChangeDay,
  onRequestSwap,
  onToggleLeave,
}) => {
  const activeDay = day ?? 1
  const dh = roster.dayHeaders.find((d) => d.day === activeDay)
  const working = roster.staff
    .map((member) => ({ member, entry: member.days[activeDay] }))
    .filter((x) => x.entry && !x.entry.isOff)

  const off = roster.staff.filter(
    (member) => !member.days[activeDay] || member.days[activeDay].isOff
  )

  return (
    <BottomSheet
      open={open && day !== null}
      onClose={onClose}
      title={`วัน${THAI_WEEKDAYS_FULL[dh?.weekdayIndex ?? 0]}ที่ ${activeDay} ${roster.monthName} ${roster.yearBE}`}
      subtitle={`${roster.hospital} · ${roster.department}${todayDay === activeDay ? ' · วันนี้' : ''}`}
      headerRight={
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={activeDay <= 1}
            onClick={() => onChangeDay(Math.max(1, activeDay - 1))}
            aria-label="วันก่อนหน้า"
            className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 active:scale-90 cursor-pointer"
            style={{ background: 'var(--bg-surface-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={activeDay >= roster.daysInMonth}
            onClick={() => onChangeDay(Math.min(roster.daysInMonth, activeDay + 1))}
            aria-label="วันถัดไป"
            className="w-8 h-8 rounded-full flex items-center justify-center disabled:opacity-30 active:scale-90 cursor-pointer"
            style={{ background: 'var(--bg-surface-soft)', color: 'var(--text-primary)' }}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Working / Leave Staff */}
        <div>
          <div
            className="text-xs font-bold uppercase tracking-wide mb-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            เจ้าหน้าที่ปฏิบัติงาน / วันลา ({working.length} คน)
          </div>

          {working.length > 0 ? (
            <div className="space-y-2.5">
              {working.map(({ member, entry }) => (
                <div
                  key={member.id}
                  className="rounded-[20px] p-3.5 space-y-2.5"
                  style={{
                    background: 'var(--bg-surface-soft)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {member.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[0.9375rem] font-bold truncate">{member.name}</div>
                        <div
                          className="text-xs truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {member.role}
                        </div>
                      </div>
                    </div>

                    {/* 1-Tap Leave Toggle Button */}
                    <button
                      type="button"
                      onClick={() => onToggleLeave(member.id, activeDay, 'ลาพักผ่อน')}
                      className="inline-flex items-center gap-1 text-[0.7rem] font-semibold px-2.5 py-1.5 rounded-full shrink-0 cursor-pointer active:scale-95 transition"
                      style={
                        entry.hasLeave
                          ? {
                              background: 'var(--bg-surface)',
                              color: '#E11D48',
                              border: '1px solid rgba(244, 63, 94, 0.35)',
                            }
                          : {
                              background: 'rgba(244, 63, 94, 0.1)',
                              color: theme === 'dark' ? '#FDA4AF' : '#BE123C',
                            }
                      }
                    >
                      <Umbrella className="w-3 h-3" />
                      {entry.hasLeave ? 'ยกเลิกลา' : '+ แจ้งลา'}
                    </button>
                  </div>

                  {/* Detailed Shift Tokens */}
                  <div className="space-y-1.5 pl-11">
                    {entry.tokens.map((tok, idx) => {
                      const swappable = isTokenSwappable(tok)
                      return (
                        <div
                          key={`${tok.code}-${idx}`}
                          className="flex flex-col gap-1.5 rounded-[12px] px-2.5 py-2"
                          style={{ background: 'var(--bg-surface)' }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <ShiftBadge
                                code={tok.code}
                                isLeave={tok.isLeave}
                                isOT={tok.isOT}
                                isSwapped={tok.isSwapped}
                                theme={theme}
                                size="sm"
                              />
                              <span
                                className="text-[0.8125rem] font-medium truncate"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                {tok.isLeave
                                  ? tok.leaveReason || 'ลาหยุด'
                                  : tok.isOT
                                    ? 'เวร OT'
                                    : 'เวรปกติ'}
                              </span>
                            </div>
                            {tok.timeRange && (
                              <span
                                className="text-xs font-semibold inline-flex items-center gap-1 tabular-nums shrink-0"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <Clock className="w-3 h-3" />
                                {tok.timeRange}
                              </span>
                            )}
                          </div>

                          {/* Swap / Leave note row */}
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              {tok.isSwapped && tok.swappedFrom && (
                                <span
                                  className="text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1"
                                  style={{
                                    background: 'var(--accent-soft)',
                                    color: 'var(--accent)',
                                  }}
                                >
                                  แลกจาก {tok.swappedFrom}
                                </span>
                              )}
                              {tok.isLeave && (
                                <span
                                  className="text-[0.7rem]"
                                  style={{ color: 'var(--text-tertiary)' }}
                                >
                                  ไม่ขึ้นเวรเช้าปกติ
                                </span>
                              )}
                            </div>

                            {swappable ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose()
                                  onRequestSwap({
                                    staffId: member.id,
                                    day: activeDay,
                                    tokenCode: tok.code,
                                  })
                                }}
                                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer active:scale-95 transition"
                                style={{
                                  background: 'var(--accent-soft)',
                                  color: 'var(--accent)',
                                }}
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                แลกเวร
                              </button>
                            ) : !tok.isLeave ? (
                              <span
                                className="inline-flex items-center gap-1 text-[0.7rem] font-medium px-2 py-0.5 rounded-full"
                                style={{
                                  background: 'var(--bg-surface-soft)',
                                  color: 'var(--text-tertiary)',
                                }}
                              >
                                <Lock className="w-2.5 h-2.5" />
                                แลกไม่ได้
                              </span>
                            ) : null}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="rounded-[20px] p-6 text-center flex flex-col items-center gap-1.5"
              style={{ background: 'var(--bg-surface-soft)' }}
            >
              <CalendarOff className="w-6 h-6" style={{ color: 'var(--text-tertiary)' }} />
              <div className="text-sm font-semibold">ไม่มีตารางเวรในวันนี้</div>
            </div>
          )}
        </div>

        {/* Off-Duty Section with quick leave tap */}
        {off.length > 0 && (
          <div>
            <div
              className="text-xs font-bold uppercase tracking-wide mb-2 flex items-center gap-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Sparkles className="w-3.5 h-3.5" /> พักเวรวันนี้ ({off.length} คน · แตะเพื่อแจ้งลา)
            </div>
            <div className="flex flex-wrap gap-2">
              {off.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onToggleLeave(member.id, activeDay, 'ลาพักผ่อน')}
                  className="inline-flex items-center gap-2 rounded-full pl-1.5 pr-3 py-1.5 cursor-pointer active:scale-95 transition"
                  style={{
                    background: 'var(--bg-surface-soft)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[0.6875rem] font-bold text-white"
                    style={{ backgroundColor: member.avatarColor }}
                  >
                    {member.initials}
                  </span>
                  <span className="text-xs font-semibold">{member.shortName}</span>
                  <span
                    className="text-[0.6875rem] font-semibold"
                    style={{ color: theme === 'dark' ? '#FDA4AF' : '#E11D48' }}
                  >
                    + ลา
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  )
}

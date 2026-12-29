import React from 'react'
import { motion } from 'framer-motion'
import { Flame, CalendarCheck2, Users, SunMedium } from 'lucide-react'
import type { MonthlyRoster, ThemeMode } from '../types/roster'
import { getShiftStyle } from '../utils/rosterParser'
import { ShiftBadge } from './ShiftBadge'

interface RecapViewProps {
  roster: MonthlyRoster
  selectedStaffId: string | null
  theme: ThemeMode
  onOpenDayDetail: (day: number) => void
}

export const RecapView: React.FC<RecapViewProps> = ({
  roster,
  selectedStaffId,
  theme,
  onOpenDayDetail,
}) => {
  const visibleStaff = selectedStaffId
    ? roster.staff.filter((s) => s.id === selectedStaffId)
    : roster.staff

  const totalShifts = selectedStaffId
    ? visibleStaff.reduce((acc, s) => acc + s.totalShifts, 0)
    : roster.grandTotalShifts

  const totalNormal = visibleStaff.reduce((acc, s) => acc + s.normalShifts, 0)
  const totalOT = visibleStaff.reduce((acc, s) => acc + s.otShifts, 0)

  // Shift distribution breakdown grouped by (isOT, timeRange)
  const rawItems = roster.shiftColumns
    .map((code) => {
      const count = selectedStaffId
        ? visibleStaff.reduce((acc, s) => acc + (s.counts[code] || 0), 0)
        : roster.totals[code] || 0
      const legend = roster.legend.find((l) => l.code === code)
      return {
        code,
        count,
        timeRange: legend?.timeRange || '',
        isOT:
          legend?.isOT ??
          (code === 'ช' || code === 'ปกติ' ? false : /x\d|\*|\+|ot/i.test(code)),
      }
    })
    .filter((item) => item.count > 0)

  const groupedMap = new Map<
    string,
    {
      key: string
      totalCount: number
      isOT: boolean
      timeRange: string
      codes: { code: string; count: number }[]
    }
  >()

  for (const item of rawItems) {
    const normTime = item.timeRange.replace(/\s+/g, ' ').trim()
    const key = normTime
      ? `${item.isOT ? 'OT' : 'NORMAL'}|${normTime}`
      : `${item.isOT ? 'OT' : 'NORMAL'}|${item.code}`
    const existing = groupedMap.get(key)
    if (existing) {
      existing.totalCount += item.count
      existing.codes.push({ code: item.code, count: item.count })
    } else {
      groupedMap.set(key, {
        key,
        totalCount: item.count,
        isOT: item.isOT,
        timeRange: normTime,
        codes: [{ code: item.code, count: item.count }],
      })
    }
  }

  const breakdownGroups = Array.from(groupedMap.values())
    .map((g) => {
      const sortedCodes = [...g.codes].sort((a, b) => b.count - a.count)
      const representativeCode = sortedCodes[0].code
      let groupLabel = representativeCode
      if (sortedCodes.length > 1) {
        const allMorning = sortedCodes.every((c) => c.code.startsWith('ช'))
        const allAfternoon = sortedCodes.every((c) => c.code.startsWith('บ'))
        const allNight = sortedCodes.every((c) => c.code.startsWith('ด'))
        if (allMorning) groupLabel = g.isOT ? 'OT เช้า' : 'เวรเช้า'
        else if (allAfternoon) groupLabel = g.isOT ? 'OT บ่าย' : 'เวรบ่าย'
        else if (allNight) groupLabel = g.isOT ? 'OT ดึก' : 'เวรดึก'
        else groupLabel = g.isOT ? 'เวร OT' : 'เวรปกติ'
      }
      return {
        ...g,
        codes: sortedCodes,
        representativeCode,
        groupLabel,
      }
    })
    .sort((a, b) => b.totalCount - a.totalCount)

  const maxBreakdown = Math.max(1, ...breakdownGroups.map((b) => b.totalCount))

  return (
    <div className="space-y-3.5">
      {/* Gentler Streak Inspired Monthly Recap Hero Card (OpenUI 1928132682) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[28px] p-5 text-white relative overflow-hidden"
        style={{
          background:
            theme === 'dark'
              ? 'linear-gradient(135deg, #2C2338 0%, #3E2232 52%, #552A26 100%)'
              : 'linear-gradient(135deg, #1E1C28 0%, #302642 52%, #F25536 130%)',
          boxShadow: '0 14px 34px rgba(24, 21, 36, 0.22)',
        }}
      >
        <div
          className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-25 blur-2xl pointer-events-none"
          style={{ background: '#FF785A' }}
        />

        <div className="flex items-center justify-between mb-3 relative z-10">
          <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm">
            สรุปประจำเดือน · {roster.monthName} {roster.yearBE}
          </span>
          <span className="text-xs opacity-80">{roster.department}</span>
        </div>

        <div className="relative z-10 mb-4">
          <div className="text-xs opacity-75 mb-0.5">เวรปฏิบัติงานรวมทั้งเดือน</div>
          <div className="text-[2rem] font-bold tracking-tight tabular-nums leading-none">
            {totalShifts} เวร
          </div>
          {roster.swaps.length > 0 && (
            <div className="text-xs opacity-80 mt-1.5">
              มีการแลกเวร OT {roster.swaps.length} รายการ
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 relative z-10">
          <div className="rounded-[16px] bg-white/12 backdrop-blur-md px-2 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[0.7rem] opacity-80 leading-tight">
              <SunMedium className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>เวรปกติ</span>
            </div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{totalNormal}</div>
          </div>
          <div className="rounded-[16px] bg-white/12 backdrop-blur-md px-2 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[0.7rem] opacity-80 leading-tight">
              <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>เวร OT</span>
            </div>
            <div className="text-xl font-bold tabular-nums mt-0.5">{totalOT}</div>
          </div>
          <div className="rounded-[16px] bg-white/12 backdrop-blur-md px-2 py-2 min-w-0">
            <div className="flex items-center gap-1 text-[0.7rem] opacity-80 leading-tight">
              <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>เจ้าหน้าที่</span>
            </div>
            <div className="text-xl font-bold tabular-nums mt-0.5">
              {visibleStaff.length}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Animated Shift Distribution Bars (Gentler Streak staggered horizontal bars) */}
      <div className="surface-card rounded-[26px] p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[0.9375rem] font-bold">สัดส่วนประเภทเวร</h3>
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            รวม {totalShifts} เวร
          </span>
        </div>

        <div className="space-y-3">
          {breakdownGroups.map((item, idx) => {
            const style = getShiftStyle(item.representativeCode, false, item.isOT)
            const pct = Math.max(8, Math.round((item.totalCount / maxBreakdown) * 100))
            return (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShiftBadge
                      code={item.groupLabel}
                      isOT={item.isOT}
                      theme={theme}
                      size="xs"
                    />
                    <span
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-xs truncate tabular-nums"
                    >
                      {item.timeRange || (item.isOT ? 'เวร OT' : 'เวรปกติ')}
                    </span>
                  </div>
                  <span className="font-bold tabular-nums shrink-0">
                    {item.totalCount} เวร
                  </span>
                </div>
                <div
                  className="h-2.5 rounded-full overflow-hidden"
                  style={{ background: 'var(--bg-surface-soft)' }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{
                      type: 'spring',
                      stiffness: 140,
                      damping: 20,
                      delay: idx * 0.05,
                    }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: style.dot }}
                  />
                </div>
                {item.codes.length > 1 && (
                  <div
                    className="text-[0.6875rem] leading-tight tabular-nums pt-0.5"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    รวมจาก:{' '}
                    {item.codes.map((c) => `${c.code} ×${c.count}`).join(' · ')}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Individual Staff Recap Cards with 31-day Activity Dot Grid (Gentler Streak 1928132682) */}
      <div className="space-y-3">
        {visibleStaff.map((member, sIdx) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: sIdx * 0.06 }}
            className="surface-card rounded-[26px] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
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
              <div className="text-right shrink-0 tabular-nums">
                <div
                  className="inline-flex items-center gap-1 text-[0.9375rem] font-bold"
                  style={{ color: 'var(--accent)' }}
                >
                  <CalendarCheck2 className="w-3.5 h-3.5" />
                  {member.totalShifts} เวร
                </div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  ปกติ {member.normalShifts} · OT {member.otShifts}
                  {member.leaveDays > 0 ? ` · ลา ${member.leaveDays}` : ''}
                </div>
              </div>
            </div>

            {/* 31-Day Colored Rhythm Dot Grid */}
            <div
              className="rounded-[18px] p-3 mb-3"
              style={{ background: 'var(--bg-surface-soft)' }}
            >
              <div className="flex items-center justify-between mb-2 text-[0.7rem]" style={{ color: 'var(--text-secondary)' }}>
                <span>จังหวะการขึ้นเวรรายวัน (1–{roster.daysInMonth})</span>
                <span>แตะที่จุดเพื่อดูวันนั้น</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {roster.dayHeaders.map((dh, dIdx) => {
                  const entry = member.days[dh.day]
                  const isOff = !entry || entry.isOff
                  const primaryTok = !isOff ? entry.tokens[0] : undefined
                  const st = primaryTok
                    ? getShiftStyle(primaryTok.code, primaryTok.isLeave, primaryTok.isOT)
                    : null
                  const isDouble = !isOff && entry.tokens.filter((t) => !t.isLeave).length >= 2

                  return (
                    <motion.button
                      key={dh.day}
                      type="button"
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: Math.min(0.3, dIdx * 0.01) }}
                      whileTap={{ scale: 0.82 }}
                      onClick={() => onOpenDayDetail(dh.day)}
                      title={`วันที่ ${dh.day}: ${entry?.raw || 'พักเวร'}`}
                      className="min-h-[2.25rem] rounded-[10px] flex items-center justify-center text-xs font-bold tabular-nums cursor-pointer relative"
                      style={{
                        backgroundColor: st ? st.dot : 'var(--bg-surface)',
                        color: st ? '#FFFFFF' : 'var(--text-tertiary)',
                        border: isDouble
                          ? '2px solid var(--text-primary)'
                          : '1px solid var(--border-hairline)',
                      }}
                    >
                      {dh.day}
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Individual Shift Count Chips */}
            <div className="flex flex-wrap gap-1.5">
              {roster.shiftColumns.map((code) => {
                const count = member.counts[code] || 0
                if (count === 0) return null
                const legendItem = roster.legend.find((l) => l.code === code)
                const isOT =
                  legendItem?.isOT ?? (code === 'ช' || code === 'ปกติ' ? false : /x\d|\*|\+|ot/i.test(code))
                return (
                  <div
                    key={code}
                    className="inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-0.5 text-xs font-semibold tabular-nums"
                    style={{
                      background: 'var(--bg-surface-soft)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ShiftBadge code={code} isOT={isOT} theme={theme} size="xs" />
                    <span>×{count}</span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

import React from 'react'
import { FileCheck2, Info } from 'lucide-react'
import type { MonthlyRoster, ThemeMode } from '../types/roster'
import { ShiftBadge } from './ShiftBadge'

interface MatrixViewProps {
  roster: MonthlyRoster
  selectedStaffId: string | null
  todayDay: number | null
  theme: ThemeMode
  onOpenDayDetail: (day: number) => void
}

export const MatrixView: React.FC<MatrixViewProps> = ({
  roster,
  selectedStaffId,
  todayDay,
  theme,
  onOpenDayDetail,
}) => {
  const visibleStaff = selectedStaffId
    ? roster.staff.filter((s) => s.id === selectedStaffId)
    : roster.staff

  return (
    <div className="space-y-3.5">
      {/* Scrollable Horizontal Roster Matrix Card */}
      <div className="surface-card rounded-[24px] overflow-hidden">
        <div
          className="px-4 py-3 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h3 className="text-[0.9375rem] font-bold">ตารางเวรรวมทั้งเดือน</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              เลื่อนซ้าย-ขวาเพื่อดูวันที่ 1–{roster.daysInMonth} · แตะที่วันเพื่อดูรายละเอียด
            </p>
          </div>
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums"
            style={{ background: 'var(--bg-surface-soft)', color: 'var(--text-secondary)' }}
          >
            {visibleStaff.length} คน
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-max border-collapse text-left">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-hairline)' }}>
                <th
                  className="sticky left-0 z-20 px-3 py-2.5 text-xs font-bold min-w-[8rem]"
                  style={{
                    background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    boxShadow: '4px 0 8px rgba(0,0,0,0.04)',
                  }}
                >
                  เจ้าหน้าที่
                </th>
                {roster.dayHeaders.map((dh) => {
                  const isToday = todayDay === dh.day
                  return (
                    <th
                      key={dh.day}
                      onClick={() => onOpenDayDetail(dh.day)}
                      className="px-1 py-2 text-center cursor-pointer min-w-[3rem] tabular-nums"
                      style={{
                        background: isToday
                          ? 'var(--accent-soft)'
                          : dh.isWeekend
                            ? 'var(--weekend-bg)'
                            : 'transparent',
                      }}
                    >
                      <div
                        className="text-xs font-bold"
                        style={{
                          color:
                            isToday || dh.isWeekend
                              ? 'var(--accent)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {dh.day}
                      </div>
                      <div
                        className="text-[0.65rem] font-medium"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {dh.weekdayShort}
                      </div>
                    </th>
                  )
                })}
                <th
                  className="px-2.5 py-2 text-center text-xs font-bold min-w-[52px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  รวม
                </th>
                <th
                  className="px-3 py-2 text-right text-xs font-bold min-w-[82px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  จำนวนเงิน
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleStaff.map((member) => (
                <tr
                  key={member.id}
                  style={{ borderBottom: '1px solid var(--border-hairline)' }}
                >
                  <td
                    className="sticky left-0 z-10 px-3 py-2.5"
                    style={{
                      background: 'var(--bg-surface)',
                      boxShadow: '4px 0 8px rgba(0,0,0,0.04)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center text-[0.6875rem] font-bold text-white shrink-0"
                        style={{ backgroundColor: member.avatarColor }}
                      >
                        {member.initials}
                      </span>
                      <div className="min-w-0 max-w-[78px]">
                        <div className="text-[0.8125rem] font-bold truncate">
                          {member.shortName}
                        </div>
                        <div
                          className="text-[0.65rem] truncate"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          {member.totalShifts} เวร
                        </div>
                      </div>
                    </div>
                  </td>

                  {roster.dayHeaders.map((dh) => {
                    const entry = member.days[dh.day]
                    const isToday = todayDay === dh.day
                    return (
                      <td
                        key={dh.day}
                        onClick={() => onOpenDayDetail(dh.day)}
                        className="px-1 py-2 text-center align-middle cursor-pointer"
                        style={{
                          background: isToday
                            ? 'var(--accent-soft)'
                            : dh.isWeekend
                              ? 'var(--weekend-bg)'
                              : 'transparent',
                        }}
                      >
                        {entry && !entry.isOff ? (
                          <div className="flex flex-col items-center gap-0.5">
                            {entry.tokens.map((tok, idx) => (
                              <ShiftBadge
                                key={`${tok.code}-${idx}`}
                                code={tok.code}
                                isLeave={tok.isLeave}
                                isOT={tok.isOT}
                                isSwapped={tok.isSwapped}
                                theme={theme}
                                size="xs"
                              />
                            ))}
                          </div>
                        ) : (
                          <span
                            className="text-[0.6875rem]"
                            style={{ color: 'var(--text-tertiary)', opacity: 0.35 }}
                          >
                            ·
                          </span>
                        )}
                      </td>
                    )
                  })}

                  <td className="px-2.5 py-2 text-center text-[0.8125rem] font-bold tabular-nums">
                    {member.totalShifts}
                  </td>
                  <td
                    className="px-3 py-2 text-right text-[0.8125rem] font-bold tabular-nums"
                    style={{ color: 'var(--accent)' }}
                  >
                    {member.amountFormatted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shift Code Legend */}
      {roster.legend.length > 0 && (
        <div className="surface-card rounded-[24px] p-4">
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h3 className="text-[0.9375rem] font-bold">คำอธิบายรหัสเวรและเวลาปฏิบัติงาน</h3>
          </div>
          <div className="space-y-2">
            {roster.legend.map((item) => (
              <div
                key={item.code}
                className="flex items-center justify-between gap-2.5 rounded-[14px] px-3 py-2"
                style={{ background: 'var(--bg-surface-soft)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ShiftBadge code={item.code} isOT={item.isOT} theme={theme} size="sm" />
                  <span
                    className="text-[0.8125rem] truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {item.description}
                  </span>
                </div>
                <span
                  className="text-[0.8125rem] font-bold tabular-nums shrink-0"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.total} เวร
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Signatories Card */}
      {roster.signatories.length > 0 && (
        <div className="surface-card rounded-[24px] p-4">
          <div className="flex items-center gap-2 mb-3">
            <FileCheck2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <h3 className="text-[0.9375rem] font-bold">ผู้รับรองตารางเวร</h3>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {roster.signatories.map((sig, idx) => (
              <div
                key={`${sig.role}-${idx}`}
                className="rounded-[15px] px-3.5 py-2.5 flex items-center justify-between gap-2"
                style={{ background: 'var(--bg-surface-soft)' }}
              >
                <div className="min-w-0">
                  <div className="text-[0.8125rem] font-bold truncate">{sig.name}</div>
                  {sig.position && (
                    <div
                      className="text-xs truncate"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {sig.position}
                    </div>
                  )}
                </div>
                <span
                  className="text-[0.7rem] font-semibold px-2.5 py-1 rounded-full shrink-0"
                  style={{
                    background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  {sig.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

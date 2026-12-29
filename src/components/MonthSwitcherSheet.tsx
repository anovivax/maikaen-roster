import React from 'react'
import { Check, Plus, Trash2, Calendar } from 'lucide-react'
import type { MonthlyRoster } from '../types/roster'
import { BottomSheet } from './BottomSheet'

interface MonthSwitcherSheetProps {
  open: boolean
  rosters: MonthlyRoster[]
  activeRosterId: string
  onClose: () => void
  onSelectRoster: (id: string) => void
  onDeleteRoster: (id: string) => void
  onOpenUpload: () => void
}

export const MonthSwitcherSheet: React.FC<MonthSwitcherSheetProps> = ({
  open,
  rosters,
  activeRosterId,
  onClose,
  onSelectRoster,
  onDeleteRoster,
  onOpenUpload,
}) => {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="เลือกเดือนตารางเวร"
      subtitle={`บันทึกไว้ในเครื่องทั้งหมด ${rosters.length} เดือน`}
    >
      <div className="space-y-2.5">
        {rosters.map((r) => {
          const isActive = r.id === activeRosterId
          return (
            <div
              key={r.id}
              onClick={() => {
                onSelectRoster(r.id)
                onClose()
              }}
              className="rounded-[20px] p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-all active:scale-[0.98]"
              style={{
                background: isActive ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                border: isActive
                  ? '1.5px solid var(--accent)'
                  : '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                  style={{
                    background: isActive ? 'var(--accent)' : 'var(--bg-surface)',
                    color: isActive ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[0.9375rem] font-bold truncate">
                    {r.monthName} {r.yearBE}
                  </div>
                  <div
                    className="text-xs truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {r.department} · {r.staff.length} คน · {r.grandTotalShifts} เวร
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isActive && (
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--accent)', color: '#FFFFFF' }}
                  >
                    <Check className="w-4 h-4" />
                  </span>
                )}
                {rosters.length > 1 && (
                  <button
                    type="button"
                    aria-label={`ลบเดือน ${r.monthName}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteRoster(r.id)
                    }}
                    className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer"
                    style={{
                      background: 'var(--bg-surface)',
                      color: 'var(--text-tertiary)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )
        })}

        <button
          type="button"
          onClick={() => {
            onClose()
            onOpenUpload()
          }}
          className="w-full mt-2 py-3.5 rounded-[18px] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
          style={{
            background: 'var(--text-primary)',
            color: 'var(--bg-surface)',
          }}
        >
          <Plus className="w-4 h-4" /> อัพโหลดตารางเวรเดือนใหม่
        </button>
      </div>
    </BottomSheet>
  )
}

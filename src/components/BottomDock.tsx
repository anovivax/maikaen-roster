import React from 'react'
import { motion } from 'framer-motion'
import { CalendarDays, Clock3, Grid3X3, BarChart3, Plus } from 'lucide-react'
import type { ActiveTab } from '../types/roster'

interface BottomDockProps {
  activeTab: ActiveTab
  onTabChange: (tab: ActiveTab) => void
  onUploadClick: () => void
}

const TABS: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'calendar', label: 'ปฏิทิน', icon: CalendarDays },
  { id: 'timeline', label: 'รายวัน', icon: Clock3 },
  { id: 'matrix', label: 'ตาราง', icon: Grid3X3 },
  { id: 'recap', label: 'สรุป', icon: BarChart3 },
]

export const BottomDock: React.FC<BottomDockProps> = ({
  activeTab,
  onTabChange,
  onUploadClick,
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 pointer-events-none flex justify-center px-4 pb-[max(14px,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-[416px] flex items-center justify-between gap-2.5 pointer-events-auto">
        {/* Amie-style Floating Capsule Pill Dock (OpenUI 1999661265) */}
        <nav
          aria-label="เมนูหลัก"
          className="glass-bar flex-1 flex items-center justify-between p-1.5 rounded-[26px]"
          style={{
            boxShadow: 'var(--shadow-dock)',
            border: '1px solid var(--border-strong)',
          }}
        >
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className="relative flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-[20px] transition-colors cursor-pointer select-none"
                style={{
                  color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeDockPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[20px]"
                    style={{
                      background: 'var(--bg-surface-soft)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  />
                )}
                <Icon
                  className={`relative z-10 w-[19px] h-[19px] transition-transform duration-200 ${
                    isActive ? 'scale-105' : ''
                  }`}
                />
                <span className="relative z-10 text-[0.7rem] font-semibold mt-0.5 leading-tight">
                  {tab.label}
                </span>
              </button>
            )
          })}
        </nav>

        {/* Tactile Coral Upload Pill Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.91 }}
          whileHover={{ scale: 1.04 }}
          onClick={onUploadClick}
          aria-label="อัพโหลดไฟล์ตารางเวร"
          className="w-[3.375rem] h-[3.375rem] rounded-[24px] flex items-center justify-center shrink-0 cursor-pointer"
          style={{
            background: 'linear-gradient(145deg, #FF6E51 0%, #F24829 100%)',
            color: '#FFFFFF',
            boxShadow: '0 10px 26px rgba(242, 72, 41, 0.38)',
          }}
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>
    </div>
  )
}

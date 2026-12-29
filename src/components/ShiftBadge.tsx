import React from 'react'
import type { ThemeMode } from '../types/roster'
import { getShiftStyle } from '../utils/rosterParser'

interface ShiftBadgeProps {
  code: string
  isLeave?: boolean
  isOT?: boolean
  isSwapped?: boolean
  theme: ThemeMode
  size?: 'xs' | 'sm' | 'md'
  className?: string
}

export const ShiftBadge: React.FC<ShiftBadgeProps> = ({
  code,
  isLeave = false,
  isOT,
  isSwapped = false,
  theme,
  size = 'sm',
  className = '',
}) => {
  const style = getShiftStyle(code, isLeave, isOT)
  const isDark = theme === 'dark'

  const sizeClasses =
    size === 'xs'
      ? 'text-[0.6875rem] leading-tight px-1.5 py-[0.18rem] rounded-[0.35rem] font-semibold'
      : size === 'md'
        ? 'text-xs leading-tight px-2.5 py-1.5 rounded-lg font-semibold'
        : 'text-xs leading-tight px-1.5 py-1 rounded-md font-semibold'

  return (
    <span
      className={`inline-flex items-center justify-center gap-0.5 whitespace-nowrap max-w-full border tabular-nums ${sizeClasses} ${className}`}
      style={{
        backgroundColor: isDark ? style.bgDark : style.bg,
        color: isDark ? style.textDark : style.text,
        borderColor: isDark ? style.borderDark : style.border,
      }}
    >
      <span>{isLeave ? 'ล' : code}</span>
      {isSwapped && !isLeave && (
        <span
          aria-label="เวรที่แลก"
          className="text-[0.625rem] leading-none opacity-85 shrink-0"
        >
          ⇄
        </span>
      )}
    </span>
  )
}

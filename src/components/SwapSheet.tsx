import React, { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeftRight,
  ArrowRight,
  AlertCircle,
  Check,
  ChevronLeft,
  Copy,
  History,
  Info,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react'
import type { MonthlyRoster, ShiftSwapRecord, ThemeMode } from '../types/roster'
import { isTokenSwappable } from '../utils/rosterParser'
import { ShiftBadge } from './ShiftBadge'

export interface SwapPrefill {
  staffId: string
  day: number
  tokenCode: string
}

interface SwapSheetProps {
  open: boolean
  roster: MonthlyRoster
  theme: ThemeMode
  defaultStaffId: string | null
  prefill?: SwapPrefill | null
  onClose: () => void
  onExecuteSwap: (input: Omit<ShiftSwapRecord, 'id' | 'createdAt'>) => void
  onRevertSwap: (swapId: string) => void
}

interface SwappableSlot {
  day: number
  weekdayShort: string
  code: string
  timeRange?: string
}

function getSwappableSlots(
  roster: MonthlyRoster,
  staffId: string
): SwappableSlot[] {
  const member = roster.staff.find((s) => s.id === staffId)
  if (!member) return []
  const slots: SwappableSlot[] = []
  for (const dh of roster.dayHeaders) {
    const entry = member.days[dh.day]
    if (!entry) continue
    for (const tok of entry.tokens) {
      if (isTokenSwappable(tok)) {
        slots.push({
          day: dh.day,
          weekdayShort: dh.weekdayShort,
          code: tok.code,
          timeRange: tok.timeRange,
        })
      }
    }
  }
  return slots
}

export const SwapSheet: React.FC<SwapSheetProps> = ({
  open,
  roster,
  theme,
  defaultStaffId,
  prefill,
  onClose,
  onExecuteSwap,
  onRevertSwap,
}) => {
  const [tab, setTab] = useState<'create' | 'history'>('create')
  const [mode, setMode] = useState<'swap' | 'transfer'>('swap')
  const [fromStaffId, setFromStaffId] = useState<string>('')
  const [fromSelection, setFromSelection] = useState<{ day: number; code: string } | null>(null)
  const [toStaffId, setToStaffId] = useState<string>('')
  const [toSelection, setToSelection] = useState<{ day: number; code: string } | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Lock body scroll and listen for Escape while full-screen modal is open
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

  // Initialize selections whenever screen opens
  useEffect(() => {
    if (!open) return
    setTab('create')
    setMode('swap')
    setNote('')
    setError(null)

    const initialFrom =
      prefill?.staffId ||
      (defaultStaffId && roster.staff.some((s) => s.id === defaultStaffId)
        ? defaultStaffId
        : roster.staff[0]?.id ?? '')

    setFromStaffId(initialFrom)
    if (prefill && prefill.staffId === initialFrom) {
      setFromSelection({ day: prefill.day, code: prefill.tokenCode })
    } else {
      setFromSelection(null)
    }

    const firstColleague = roster.staff.find((s) => s.id !== initialFrom)?.id ?? ''
    setToStaffId(firstColleague)
    setToSelection(null)
  }, [open, prefill, defaultStaffId, roster])

  const fromStaff = useMemo(
    () => roster.staff.find((s) => s.id === fromStaffId),
    [roster.staff, fromStaffId]
  )
  const toStaff = useMemo(
    () => roster.staff.find((s) => s.id === toStaffId),
    [roster.staff, toStaffId]
  )

  const fromSlots = useMemo(
    () => (fromStaffId ? getSwappableSlots(roster, fromStaffId) : []),
    [roster, fromStaffId]
  )
  const toSlots = useMemo(
    () => (toStaffId ? getSwappableSlots(roster, toStaffId) : []),
    [roster, toStaffId]
  )

  const colleagues = useMemo(
    () => roster.staff.filter((s) => s.id !== fromStaffId),
    [roster.staff, fromStaffId]
  )

  useEffect(() => {
    if (!fromStaffId) return
    if (toStaffId === fromStaffId || !roster.staff.some((s) => s.id === toStaffId)) {
      const next = roster.staff.find((s) => s.id !== fromStaffId)?.id ?? ''
      setToStaffId(next)
      setToSelection(null)
    }
  }, [fromStaffId, toStaffId, roster.staff])

  const transferConflictWarning = useMemo(() => {
    if (!toStaff || !fromSelection) return null
    const targetDayEntry = toStaff.days[fromSelection.day]
    if (!targetDayEntry) return null
    if (targetDayEntry.tokens.some((t) => !t.isLeave && t.code === fromSelection.code)) {
      return `${toStaff.shortName} มีเวร ${fromSelection.code} ในวันที่ ${fromSelection.day} อยู่แล้ว`
    }
    if (targetDayEntry.hasLeave) {
      return `หมายเหตุ: ${toStaff.shortName} มีวันลา [ล] ในวันที่ ${fromSelection.day}`
    }
    return null
  }, [toStaff, fromSelection])

  const swapConflictError = useMemo(() => {
    if (mode !== 'swap' || !fromStaff || !toStaff || !fromSelection || !toSelection) return null
    const toTarget = toStaff.days[fromSelection.day]
    if (toTarget?.tokens.some((t) => !t.isLeave && t.code === fromSelection.code)) {
      return `${toStaff.shortName} มีเวร ${fromSelection.code} ในวันที่ ${fromSelection.day} อยู่แล้ว`
    }
    const fromTarget = fromStaff.days[toSelection.day]
    if (fromTarget?.tokens.some((t) => !t.isLeave && t.code === toSelection.code)) {
      return `${fromStaff.shortName} มีเวร ${toSelection.code} ในวันที่ ${toSelection.day} อยู่แล้ว`
    }
    return null
  }, [mode, fromStaff, toStaff, fromSelection, toSelection])

  const canSubmit =
    Boolean(fromStaff && toStaff && fromSelection) &&
    (mode === 'transfer'
      ? !transferConflictWarning?.includes('อยู่แล้ว')
      : Boolean(toSelection && !swapConflictError))

  const handleSubmit = () => {
    setError(null)
    if (!fromStaff || !toStaff || !fromSelection) {
      setError('กรุณาเลือกเวร OT และเพื่อนร่วมแผนกให้ครบถ้วน')
      return
    }
    if (mode === 'swap' && !toSelection) {
      setError('กรุณาเลือกเวร OT ของเพื่อนร่วมแผนกที่ต้องการแลก')
      return
    }
    try {
      onExecuteSwap({
        mode,
        fromStaffId: fromStaff.id,
        fromStaffName: fromStaff.name,
        fromStaffShortName: fromStaff.shortName,
        fromDay: fromSelection.day,
        fromTokenCode: fromSelection.code,
        toStaffId: toStaff.id,
        toStaffName: toStaff.name,
        toStaffShortName: toStaff.shortName,
        toDay: mode === 'swap' ? toSelection?.day : undefined,
        toTokenCode: mode === 'swap' ? toSelection?.code : undefined,
        note: note.trim() || undefined,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถทำรายการแลกเวรได้')
    }
  }

  const handleCopyForLine = async (rec: ShiftSwapRecord) => {
    const lineText =
      rec.mode === 'swap'
        ? [
            `📋 แจ้งแลกเวร OT (${roster.department} · ${roster.monthName} ${roster.yearBE})`,
            `• ${rec.fromStaffName} วันที่ ${rec.fromDay} (${rec.fromTokenCode})`,
            `⇄ แลกกับ ${rec.toStaffName} วันที่ ${rec.toDay} (${rec.toTokenCode})`,
            rec.note ? `หมายเหตุ: ${rec.note}` : '',
          ]
            .filter(Boolean)
            .join('\n')
        : [
            `📋 แจ้งฝากขึ้นเวร OT แทน (${roster.department} · ${roster.monthName} ${roster.yearBE})`,
            `• ${rec.fromStaffName} วันที่ ${rec.fromDay} (${rec.fromTokenCode})`,
            `→ ผู้ขึ้นเวรแทน: ${rec.toStaffName}`,
            rec.note ? `หมายเหตุ: ${rec.note}` : '',
          ]
            .filter(Boolean)
            .join('\n')

    try {
      await navigator.clipboard.writeText(lineText)
      setCopiedId(rec.id)
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === rec.id ? null : curr))
      }, 2200)
    } catch {
      // clipboard fallback ignored
    }
  }

  const handleRevert = (swapId: string) => {
    setError(null)
    try {
      onRevertSwap(swapId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถยกเลิกการแลกเวรได้')
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="แลกเวร OT ภายในแผนก"
        >
          {/* Full-screen mobile container */}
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
                      แลกเวร OT ภายในแผนก
                    </h2>
                    <p
                      className="text-xs truncate mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {roster.department} · {roster.monthName} {roster.yearBE}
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
                    { id: 'create', label: 'ทำรายการแลกเวร', icon: ArrowLeftRight },
                    {
                      id: 'history',
                      label: `ประวัติการแลก (${roster.swaps.length})`,
                      icon: History,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const active = tab === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id)
                        setError(null)
                      }}
                      className="relative py-2 px-2.5 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{
                        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="swapFullScreenTabPill"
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

            {/* Single Smooth Native Scroll Area (ZERO nested scrollboxes!) */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4">
              {tab === 'create' ? (
                <>
                  {/* OT-Only Policy Banner */}
                  <div
                    className="rounded-[16px] px-3.5 py-2.5 flex items-start gap-2 text-xs"
                    style={{
                      background: 'rgba(245, 158, 11, 0.12)',
                      color: theme === 'dark' ? '#FCD34D' : '#92400E',
                      border: '1px solid rgba(245, 158, 11, 0.25)',
                    }}
                  >
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      แลกได้เฉพาะ<strong>เวร OT</strong> เท่านั้น · เวรปกติ (เช่น ช ปกติ) และวันลาไม่สามารถแลกได้
                    </span>
                  </div>

                  {/* Swap Mode Toggle */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('swap')
                        setError(null)
                      }}
                      className="py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
                      style={{
                        background: mode === 'swap' ? 'var(--text-primary)' : 'var(--bg-surface)',
                        color: mode === 'swap' ? 'var(--bg-surface)' : 'var(--text-secondary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      แลกเวรกัน (2 ฝั่ง)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('transfer')
                        setToSelection(null)
                        setError(null)
                      }}
                      className="py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
                      style={{
                        background: mode === 'transfer' ? 'var(--text-primary)' : 'var(--bg-surface)',
                        color: mode === 'transfer' ? 'var(--bg-surface)' : 'var(--text-secondary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      ฝากขึ้นเวรแทน (1 ฝั่ง)
                    </button>
                  </div>

                  {/* Step 1: Source Staff & OT Shift (Full natural height, no inner scroll) */}
                  <section className="surface-card rounded-[22px] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[0.8125rem] font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        1. เลือกเวร OT ที่ต้องการแลกออก
                      </span>
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {fromSlots.length} เวร OT
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      {roster.staff.map((m) => {
                        const active = m.id === fromStaffId
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setFromStaffId(m.id)
                              setFromSelection(null)
                              setError(null)
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition active:scale-95"
                            style={{
                              background: active ? 'var(--accent)' : 'var(--bg-surface-soft)',
                              color: active ? '#FFFFFF' : 'var(--text-primary)',
                            }}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: active ? '#FFFFFF' : m.avatarColor }}
                            />
                            {m.shortName}
                          </button>
                        )
                      })}
                    </div>

                    {fromSlots.length > 0 ? (
                      <div className="grid grid-cols-3 gap-2">
                        {fromSlots.map((slot) => {
                          const selected =
                            fromSelection?.day === slot.day && fromSelection?.code === slot.code
                          return (
                            <button
                              key={`from-${slot.day}-${slot.code}`}
                              type="button"
                              onClick={() => {
                                setFromSelection({ day: slot.day, code: slot.code })
                                setError(null)
                              }}
                              className="rounded-[14px] py-2.5 px-1.5 flex flex-col items-center gap-1.5 cursor-pointer transition active:scale-95"
                              style={{
                                background: selected ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                                border: selected
                                  ? '1.5px solid var(--accent)'
                                  : '1px solid var(--border-hairline)',
                              }}
                            >
                              <span className="text-[0.8125rem] font-bold tabular-nums">
                                {slot.day} ({slot.weekdayShort})
                              </span>
                              <ShiftBadge code={slot.code} isOT theme={theme} size="xs" />
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <div
                        className="rounded-[14px] py-5 px-3 text-center text-xs"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {fromStaff?.shortName} ไม่มีเวร OT ที่แลกได้ในเดือนนี้
                      </div>
                    )}
                  </section>

                  {/* Step 2: Colleague & Optional Counter Shift (Full natural height) */}
                  <section className="surface-card rounded-[22px] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[0.8125rem] font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {mode === 'swap'
                          ? '2. เลือกเพื่อนร่วมแผนกและเวร OT ที่แลกกัน'
                          : '2. เลือกเพื่อนร่วมแผนกที่จะขึ้นเวรแทน'}
                      </span>
                      {mode === 'swap' && (
                        <span
                          className="text-xs font-semibold tabular-nums"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          {toSlots.length} เวร OT
                        </span>
                      )}
                    </div>

                    {colleagues.length > 0 ? (
                      <>
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                          {colleagues.map((m) => {
                            const active = m.id === toStaffId
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  setToStaffId(m.id)
                                  setToSelection(null)
                                  setError(null)
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition active:scale-95"
                                style={{
                                  background: active ? 'var(--text-primary)' : 'var(--bg-surface-soft)',
                                  color: active ? 'var(--bg-surface)' : 'var(--text-primary)',
                                }}
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: m.avatarColor }}
                                />
                                {m.shortName}
                              </button>
                            )
                          })}
                        </div>

                        {mode === 'swap' &&
                          (toSlots.length > 0 ? (
                            <div className="grid grid-cols-3 gap-2">
                              {toSlots.map((slot) => {
                                const selected =
                                  toSelection?.day === slot.day && toSelection?.code === slot.code
                                return (
                                  <button
                                    key={`to-${slot.day}-${slot.code}`}
                                    type="button"
                                    onClick={() => {
                                      setToSelection({ day: slot.day, code: slot.code })
                                      setError(null)
                                    }}
                                    className="rounded-[14px] py-2.5 px-1.5 flex flex-col items-center gap-1.5 cursor-pointer transition active:scale-95"
                                    style={{
                                      background: selected
                                        ? 'var(--accent-soft)'
                                        : 'var(--bg-surface-soft)',
                                      border: selected
                                        ? '1.5px solid var(--accent)'
                                        : '1px solid var(--border-hairline)',
                                    }}
                                  >
                                    <span className="text-[0.8125rem] font-bold tabular-nums">
                                      {slot.day} ({slot.weekdayShort})
                                    </span>
                                    <ShiftBadge code={slot.code} isOT theme={theme} size="xs" />
                                  </button>
                                )
                              })}
                            </div>
                          ) : (
                            <div
                              className="rounded-[14px] py-5 px-3 text-center text-xs"
                              style={{
                                background: 'var(--bg-surface-soft)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {toStaff?.shortName} ไม่มีเวร OT ที่แลกได้ในเดือนนี้
                            </div>
                          ))}

                        {mode === 'transfer' && transferConflictWarning && (
                          <div
                            className="rounded-[14px] px-3 py-2 flex items-start gap-2 text-xs"
                            style={{
                              background: transferConflictWarning.includes('อยู่แล้ว')
                                ? 'rgba(244, 63, 94, 0.12)'
                                : 'rgba(245, 158, 11, 0.12)',
                              color: transferConflictWarning.includes('อยู่แล้ว')
                                ? '#E11D48'
                                : theme === 'dark'
                                  ? '#FCD34D'
                                  : '#92400E',
                            }}
                          >
                            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{transferConflictWarning}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div
                        className="rounded-[14px] py-5 px-3 text-center text-xs"
                        style={{
                          background: 'var(--bg-surface-soft)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        แผนกนี้มีเจ้าหน้าที่เพียง 1 คน จึงไม่สามารถแลกเวรได้
                      </div>
                    )}
                  </section>

                  {/* Optional Note */}
                  <div className="pb-2">
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="หมายเหตุ (ไม่บังคับ) เช่น ติดธุระครอบครัว"
                      className="w-full rounded-[16px] px-4 py-3 text-xs outline-none"
                      style={{
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    />
                  </div>
                </>
              ) : (
                /* Swap History Tab */
                <div className="space-y-2.5 pb-6">
                  {error && (
                    <div
                      className="rounded-[14px] p-3 flex items-start gap-2 text-xs"
                      style={{
                        background: 'rgba(244, 63, 94, 0.12)',
                        color: '#E11D48',
                      }}
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {roster.swaps.length === 0 ? (
                    <div className="surface-card rounded-[24px] py-12 px-4 text-center space-y-1.5">
                      <History
                        className="w-8 h-8 mx-auto"
                        style={{ color: 'var(--text-tertiary)' }}
                      />
                      <div className="text-sm font-semibold">ยังไม่มีประวัติการแลกเวร</div>
                      <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        รายการแลกเวร OT ของเดือนนี้จะแสดงที่นี่
                      </div>
                    </div>
                  ) : (
                    roster.swaps.map((rec) => (
                      <div
                        key={rec.id}
                        className="surface-card rounded-[22px] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-[0.7rem] font-bold px-2.5 py-0.5 rounded-full"
                            style={{
                              background: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {rec.mode === 'swap' ? 'แลกเวรกัน' : 'ขึ้นเวรแทน'}
                          </span>
                          <span
                            className="text-[0.7rem] tabular-nums"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {new Date(rec.createdAt).toLocaleDateString('th-TH', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs font-bold">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="truncate">
                              {rec.fromStaffShortName} · {rec.fromDay} {roster.monthShort}
                            </span>
                            <ShiftBadge code={rec.fromTokenCode} isOT theme={theme} size="xs" />
                          </div>
                          {rec.mode === 'swap' ? (
                            <ArrowLeftRight
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: 'var(--text-tertiary)' }}
                            />
                          ) : (
                            <ArrowRight
                              className="w-3.5 h-3.5 shrink-0"
                              style={{ color: 'var(--text-tertiary)' }}
                            />
                          )}
                          {rec.mode === 'swap' && rec.toDay && rec.toTokenCode ? (
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate">
                                {rec.toStaffShortName} · {rec.toDay} {roster.monthShort}
                              </span>
                              <ShiftBadge code={rec.toTokenCode} isOT theme={theme} size="xs" />
                            </div>
                          ) : (
                            <span className="truncate">{rec.toStaffShortName}</span>
                          )}
                        </div>

                        {rec.note && (
                          <div
                            className="text-xs rounded-[12px] px-3 py-2"
                            style={{
                              background: 'var(--bg-surface-soft)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            หมายเหตุ: {rec.note}
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopyForLine(rec)}
                            className="flex-1 py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                            style={{
                              background: 'var(--bg-surface-soft)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {copiedId === rec.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span>คัดลอกแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>คัดลอกส่ง LINE</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevert(rec.id)}
                            className="py-2.5 px-3.5 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
                            style={{
                              background: 'rgba(244, 63, 94, 0.12)',
                              color: '#E11D48',
                            }}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>ยกเลิกการแลก</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Sticky Bottom Action Footer (create tab only) */}
            {tab === 'create' && (
              <footer
                className="shrink-0 glass-bar px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] space-y-2.5"
                style={{ borderTop: '1px solid var(--border-strong)' }}
              >
                {/* Live Selection Preview */}
                {fromStaff && toStaff && fromSelection && (mode === 'transfer' || toSelection) ? (
                  <div
                    className="rounded-[14px] px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold"
                    style={{
                      background: 'var(--accent-soft)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate">
                        {fromStaff.shortName} ({fromSelection.day})
                      </span>
                      <ShiftBadge code={fromSelection.code} isOT theme={theme} size="xs" />
                    </div>
                    {mode === 'swap' ? (
                      <ArrowLeftRight
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    ) : (
                      <ArrowRight
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--accent)' }}
                      />
                    )}
                    {mode === 'swap' && toSelection ? (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate">
                          {toStaff.shortName} ({toSelection.day})
                        </span>
                        <ShiftBadge code={toSelection.code} isOT theme={theme} size="xs" />
                      </div>
                    ) : (
                      <span className="truncate">{toStaff.shortName} ขึ้นแทน</span>
                    )}
                  </div>
                ) : (
                  <div
                    className="text-center text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {!fromSelection
                      ? 'แตะเลือกเวร OT ในข้อ 1 ก่อนครับ'
                      : mode === 'swap' && !toSelection
                        ? 'แตะเลือกเวร OT ของเพื่อนในข้อ 2 เพื่อสลับ'
                        : 'เลือกเพื่อนร่วมแผนกที่ต้องการ'}
                  </div>
                )}

                {(error || swapConflictError) && (
                  <div
                    className="rounded-[12px] px-3 py-2 flex items-start gap-2 text-xs"
                    style={{
                      background: 'rgba(244, 63, 94, 0.12)',
                      color: '#E11D48',
                    }}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error || swapConflictError}</span>
                  </div>
                )}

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
                  {mode === 'swap' ? 'ยืนยันการแลกเวร OT' : 'ยืนยันฝากขึ้นเวร OT แทน'}
                </motion.button>
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

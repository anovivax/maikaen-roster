import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowLeftRight,
  CalendarClock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Moon,
  RefreshCw,
  Sun,
  Upload,
  Umbrella,
  CheckCircle2,
  UserCircle2,
} from 'lucide-react'
import {
  DEPARTMENTS,
  type ActiveTab,
  type CalendarEvent,
  type DepartmentId,
  type DeviceOwner,
  type FontScaleMode,
  type MonthlyRoster,
  type ShiftSwapRecord,
  type SyncStatus,
  type ThemeMode,
} from './types/roster'
import {
  getActiveFirebaseUrl,
  normalizeFirebaseUrl,
  saveFirebaseUrl,
} from './config/cloudConfig'
import {
  deleteEventFromCloud,
  deleteRosterFromCloud,
  fetchCloudState,
  pushAllEventsToCloud,
  pushAllRostersToCloud,
  pushEventToCloud,
  pushRosterToCloud,
  sortEvents,
  testFirebaseConnection,
} from './utils/cloudSync'
import {
  applyShiftSwap,
  revertShiftSwap,
  toggleStaffLeave,
} from './utils/rosterParser'
import {
  hasCompletedOnboarding,
  loadDepartment,
  loadDeviceOwner,
  loadEvents,
  loadFontScale,
  loadInitialRosters,
  loadTheme,
  markOnboardingCompleted,
  saveDepartment,
  saveDeviceOwner,
  saveEvents,
  saveFontScale,
  saveRosters,
  saveTheme,
  sortRosters,
} from './utils/storage'
import { BottomDock } from './components/BottomDock'
import { CalendarView } from './components/CalendarView'
import { TimelineView } from './components/TimelineView'
import { MatrixView } from './components/MatrixView'
import { RecapView } from './components/RecapView'
import { DayDetailSheet } from './components/DayDetailSheet'
import { UploadSheet } from './components/UploadSheet'
import { MonthSwitcherSheet } from './components/MonthSwitcherSheet'
import { OwnerSetupSheet } from './components/OwnerSetupSheet'
import { SwapSheet, type SwapPrefill } from './components/SwapSheet'
import { LeaveSheet } from './components/LeaveSheet'
import { EventSheet } from './components/EventSheet'

function resolveOwnerStaffId(
  roster: MonthlyRoster | undefined,
  owner: DeviceOwner | null
): string | null {
  if (!roster || !owner) return null
  const match = roster.staff.find(
    (s) => s.name.trim() === owner.name.trim()
  )
  return match ? match.id : null
}

export function App() {
  const [rosters, setRosters] = useState<MonthlyRoster[]>(() => loadInitialRosters())
  const [events, setEvents] = useState<CalendarEvent[]>(() => loadEvents())
  const [firebaseUrl, setFirebaseUrl] = useState<string>(() => getActiveFirebaseUrl())
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    getActiveFirebaseUrl() ? 'syncing' : 'local'
  )
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [activeDepartment, setActiveDepartment] = useState<DepartmentId>(() =>
    loadDepartment()
  )
  const [activeRosterId, setActiveRosterId] = useState<string>(() => {
    const initialRosters = loadInitialRosters()
    const initialDept = loadDepartment()
    const deptList = initialRosters.filter((r) => r.departmentId === initialDept)
    return deptList[deptList.length - 1]?.id ?? ''
  })
  const [deviceOwner, setDeviceOwner] = useState<DeviceOwner | null>(() =>
    loadDeviceOwner(loadDepartment())
  )
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(() => {
    const initialRosters = loadInitialRosters()
    const initialDept = loadDepartment()
    const deptList = initialRosters.filter((r) => r.departmentId === initialDept)
    return resolveOwnerStaffId(deptList[deptList.length - 1], loadDeviceOwner(initialDept))
  })
  const [activeTab, setActiveTab] = useState<ActiveTab>('calendar')
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme())
  const [fontScale, setFontScale] = useState<FontScaleMode>(() => loadFontScale())

  const departmentRosterCounts = useMemo<Record<DepartmentId, number>>(
    () => ({
      radiology: rosters.filter((r) => r.departmentId === 'radiology').length,
      medtech: rosters.filter((r) => r.departmentId === 'medtech').length,
    }),
    [rosters]
  )

  const departmentRosters = useMemo(
    () => rosters.filter((r) => r.departmentId === activeDepartment),
    [rosters, activeDepartment]
  )

  const activeDeptInfo = useMemo(
    () => DEPARTMENTS.find((d) => d.id === activeDepartment) ?? DEPARTMENTS[0],
    [activeDepartment]
  )

  const activeRoster = useMemo(
    () =>
      departmentRosters.find((r) => r.id === activeRosterId) ??
      departmentRosters[departmentRosters.length - 1],
    [departmentRosters, activeRosterId]
  )

  const ownerMember = useMemo(
    () =>
      deviceOwner && activeRoster
        ? activeRoster.staff.find((s) => s.name.trim() === deviceOwner.name.trim()) ?? null
        : null,
    [activeRoster, deviceOwner]
  )

  // Detect if active roster matches today's month & year
  const todayDay = useMemo(() => {
    if (!activeRoster) return null
    const now = new Date()
    if (
      now.getFullYear() === activeRoster.yearAD &&
      now.getMonth() + 1 === activeRoster.month
    ) {
      return now.getDate()
    }
    return null
  }, [activeRoster])

  const [selectedDay, setSelectedDay] = useState<number>(() => todayDay ?? 1)
  const [detailDay, setDetailDay] = useState<number | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const [isFirstOnboarding, setIsFirstOnboarding] = useState<boolean>(
    () => !hasCompletedOnboarding()
  )
  const [ownerSheetOpen, setOwnerSheetOpen] = useState<boolean>(
    () => !hasCompletedOnboarding()
  )
  const [swapSheetOpen, setSwapSheetOpen] = useState(false)
  const [swapPrefill, setSwapPrefill] = useState<SwapPrefill | null>(null)
  const [leaveSheetOpen, setLeaveSheetOpen] = useState(false)
  const [eventSheetOpen, setEventSheetOpen] = useState(false)
  const [eventSheetDay, setEventSheetDay] = useState<number>(() => todayDay ?? 1)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const monthEvents = useMemo(() => {
    if (!activeRoster) return []
    return sortEvents(
      events.filter(
        (e) =>
          e.yearAD === activeRoster.yearAD &&
          e.month === activeRoster.month &&
          (e.scope === 'all' || e.scope === activeDepartment)
      )
    )
  }, [events, activeRoster, activeDepartment])

  useEffect(() => {
    saveEvents(events)
  }, [events])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    saveTheme(theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-font-scale', fontScale)
    saveFontScale(fontScale)
  }, [fontScale])

  useEffect(() => {
    saveRosters(rosters)
  }, [rosters])

  useEffect(() => {
    saveDepartment(activeDepartment)
  }, [activeDepartment])

  // Sync selectedDay and auto-select deviceOwner when switching months/departments
  useEffect(() => {
    const ownerForDept = loadDeviceOwner(activeDepartment)
    setDeviceOwner(ownerForDept)
    if (!activeRoster) {
      setSelectedStaffId(null)
      return
    }
    setSelectedDay((prev) => {
      if (todayDay) return todayDay
      return Math.min(prev, activeRoster.daysInMonth)
    })
    setSelectedStaffId(resolveOwnerStaffId(activeRoster, ownerForDept))
  }, [activeDepartment, activeRoster?.id, todayDay])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 2800)
  }, [])

  const pullFromCloud = useCallback(
    async (targetUrl: string, seedIfEmpty = false, notify = false) => {
      if (!targetUrl) return
      setSyncStatus('syncing')
      try {
        const cloud = await fetchCloudState(targetUrl)
        if (cloud.isEmpty && seedIfEmpty) {
          await Promise.all([
            pushAllRostersToCloud(targetUrl, rosters),
            pushAllEventsToCloud(targetUrl, events),
          ])
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
          if (notify) showToast('อัปโหลดข้อมูลเริ่มต้นขึ้น Firebase เรียบร้อย')
          return
        }
        if (cloud.rosters.length > 0) {
          setRosters(cloud.rosters)
        }
        setEvents(cloud.events)
        setSyncStatus('synced')
        setLastSyncedAt(new Date().toISOString())
        if (notify) showToast('รีเฟรชข้อมูลล่าสุดจากคลาวด์แล้ว')
      } catch {
        setSyncStatus('error')
        if (notify) showToast('ไม่สามารถซิงก์กับ Firebase ได้ (แสดงข้อมูลในเครื่อง)')
      }
    },
    [events, rosters, showToast]
  )

  // Auto-pull latest data on launch when Firebase URL is configured
  useEffect(() => {
    if (!firebaseUrl) {
      setSyncStatus('local')
      return
    }
    void pullFromCloud(firebaseUrl, false, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firebaseUrl])

  const handleConnectFirebase = async (rawUrl: string) => {
    const normalized = normalizeFirebaseUrl(rawUrl)
    if (!normalized) {
      throw new Error('กรุณากรอกลิงก์ Firebase Realtime Database')
    }
    const ok = await testFirebaseConnection(normalized)
    if (!ok) {
      throw new Error(
        'ไม่สามารถอ่านฐานข้อมูลได้ กรุณาตรวจสอบลิงก์และตั้งค่า Rules (.read/.write: true)'
      )
    }
    saveFirebaseUrl(normalized)
    setFirebaseUrl(normalized)
    await pullFromCloud(normalized, true, true)
  }

  const handleDisconnectFirebase = () => {
    saveFirebaseUrl('')
    setFirebaseUrl('')
    setSyncStatus('local')
    setLastSyncedAt(null)
    showToast('ตัดการเชื่อมต่อ Firebase แล้ว (เก็บเฉพาะในเครื่อง)')
  }

  const handleManualSync = async () => {
    if (!firebaseUrl) return
    await pullFromCloud(firebaseUrl, false, true)
  }

  const handleSelectDepartment = (dept: DepartmentId) => {
    setActiveDepartment(dept)
    saveDepartment(dept)
    const ownerForDept = loadDeviceOwner(dept)
    setDeviceOwner(ownerForDept)
    const nextList = rosters.filter((r) => r.departmentId === dept)
    const latest = nextList[nextList.length - 1]
    setActiveRosterId(latest?.id ?? '')
    setSelectedStaffId(resolveOwnerStaffId(latest, ownerForDept))
  }

  const handleSelectOwner = (owner: DeviceOwner | null) => {
    setDeviceOwner(owner)
    saveDeviceOwner(activeDepartment, owner)
    markOnboardingCompleted()
    setIsFirstOnboarding(false)
    setOwnerSheetOpen(false)
    setSelectedStaffId(resolveOwnerStaffId(activeRoster, owner))
    if (owner) {
      showToast(`ตั้งค่าเครื่องนี้ให้แสดงเวรของ ${owner.shortName} แล้ว`)
    } else {
      showToast(`เข้าสู่หน้าแผนก ${activeDeptInfo.name} (แสดงทุกคน)`)
    }
  }

  const handleCloseOwnerSheet = () => {
    if (isFirstOnboarding) {
      markOnboardingCompleted()
      setIsFirstOnboarding(false)
    }
    setOwnerSheetOpen(false)
  }

  const handleImportRosters = (imported: MonthlyRoster[]) => {
    setRosters((prev) => {
      const map = new Map<string, MonthlyRoster>()
      for (const r of prev) map.set(r.id, r)
      for (const r of imported) map.set(r.id, r)
      return sortRosters(Array.from(map.values()))
    })
    const latest = imported[imported.length - 1]
    if (latest) {
      setActiveDepartment(latest.departmentId)
      saveDepartment(latest.departmentId)
      setActiveRosterId(latest.id)
      const ownerForDept = loadDeviceOwner(latest.departmentId)
      setDeviceOwner(ownerForDept)
      setSelectedStaffId(resolveOwnerStaffId(latest, ownerForDept))
      showToast(
        imported.length === 1
          ? `นำเข้าตารางเวร ${latest.department} · ${latest.monthName} ${latest.yearBE} แล้ว`
          : `นำเข้าตารางเวร ${imported.length} เดือนเรียบร้อยแล้ว`
      )
    }
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void pushAllRostersToCloud(firebaseUrl, imported)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleDeleteRoster = (id: string) => {
    setRosters((prev) => {
      const next = prev.filter((r) => r.id !== id)
      const nextDeptList = next.filter((r) => r.departmentId === activeDepartment)
      if (id === activeRosterId) {
        setActiveRosterId(nextDeptList[nextDeptList.length - 1]?.id ?? '')
      }
      return next
    })
    showToast('ลบตารางเวรเดือนที่เลือกแล้ว')
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void deleteRosterFromCloud(firebaseUrl, id)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleRequestSwap = (prefill: SwapPrefill) => {
    setSwapPrefill(prefill)
    setSwapSheetOpen(true)
  }

  const handleExecuteSwap = (input: Omit<ShiftSwapRecord, 'id' | 'createdAt'>) => {
    if (!activeRoster) return
    const updated = applyShiftSwap(activeRoster, input)
    setRosters((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    showToast(
      input.mode === 'swap'
        ? `แลกเวร OT ระหว่าง ${input.fromStaffShortName} ⇄ ${input.toStaffShortName} สำเร็จ`
        : `ฝากเวร OT ให้ ${input.toStaffShortName} ขึ้นแทนแล้ว`
    )
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void pushRosterToCloud(firebaseUrl, updated)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleRevertSwap = (swapId: string) => {
    if (!activeRoster) return
    const updated = revertShiftSwap(activeRoster, swapId)
    setRosters((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    showToast('ยกเลิกการแลกเวรและคืนค่าเดิมเรียบร้อยแล้ว')
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void pushRosterToCloud(firebaseUrl, updated)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleToggleLeave = (staffId: string, day: number, reason?: string) => {
    if (!activeRoster) return
    const { roster: updated, action } = toggleStaffLeave(activeRoster, staffId, day, {
      reason,
    })
    setRosters((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    const member = activeRoster.staff.find((s) => s.id === staffId)
    if (action === 'added') {
      showToast(`เพิ่มวันลาวันที่ ${day} ของ ${member?.shortName ?? ''} (ซ่อนเวรเช้าแล้ว)`)
    } else {
      showToast(`ยกเลิกวันลาวันที่ ${day} ของ ${member?.shortName ?? ''} เรียบร้อยแล้ว`)
    }
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void pushRosterToCloud(firebaseUrl, updated)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleOpenAddEvent = (day: number) => {
    setEditingEvent(null)
    setEventSheetDay(day)
    setEventSheetOpen(true)
  }

  const handleOpenEditEvent = (ev: CalendarEvent) => {
    setEditingEvent(ev)
    setEventSheetDay(ev.day)
    setEventSheetOpen(true)
  }

  const handleSaveEvent = (ev: CalendarEvent) => {
    const isEdit = events.some((x) => x.id === ev.id)
    setEvents((prev) => {
      const next = prev.filter((x) => x.id !== ev.id)
      next.push(ev)
      return sortEvents(next)
    })
    showToast(isEdit ? 'บันทึกการแก้ไขประชุมแล้ว' : `เพิ่ม "${ev.title}" วันที่ ${ev.day} แล้ว`)
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void pushEventToCloud(firebaseUrl, ev)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const handleDeleteEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((x) => x.id !== eventId))
    showToast('ลบรายการประชุม/อีเวนต์แล้ว')
    if (firebaseUrl) {
      setSyncStatus('syncing')
      void deleteEventFromCloud(firebaseUrl, eventId)
        .then(() => {
          setSyncStatus('synced')
          setLastSyncedAt(new Date().toISOString())
        })
        .catch(() => setSyncStatus('error'))
    }
  }

  const activeIdx = departmentRosters.findIndex((r) => r.id === activeRoster?.id)
  const canPrevMonth = activeIdx > 0
  const canNextMonth = activeIdx >= 0 && activeIdx < departmentRosters.length - 1
  const DeptIcon = activeDepartment === 'radiology' ? Activity : FlaskConical
  const otherDepartment: DepartmentId =
    activeDepartment === 'radiology' ? 'medtech' : 'radiology'
  const otherDeptInfo =
    DEPARTMENTS.find((d) => d.id === otherDepartment) ?? DEPARTMENTS[0]

  return (
    <div className="app-shell">
      {/* Top Frosted Mobile Header (Amie 2494043873 style) */}
      <header
        className="sticky top-0 z-30 glass-bar px-4 pt-[max(14px,env(safe-area-inset-top))] pb-3"
        style={{ borderBottom: '1px solid var(--border-hairline)' }}
      >
        {/* Top micro-row: Clickable Department badge + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => setOwnerSheetOpen(true)}
            className="flex items-center gap-2 min-w-0 cursor-pointer active:opacity-75 transition"
            aria-label="สลับแผนกหรือเปลี่ยนเจ้าของเครื่อง"
          >
            <img
              src="./icon-192.png"
              alt="ตารางเวร"
              className="w-7 h-7 rounded-[9px] shrink-0 object-cover border border-black/5 shadow-xs bg-white"
            />
            <span
              className="text-xs font-semibold truncate"
              style={{ color: 'var(--text-secondary)' }}
            >
              {activeRoster?.hospital ?? 'โรงพยาบาลไม้แก่น'} · {activeDeptInfo.shortName}
            </span>
            <ChevronDown
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--text-tertiary)' }}
            />
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Swap OT Button */}
            {activeRoster && (
              <button
                type="button"
                onClick={() => {
                  setSwapPrefill(null)
                  setSwapSheetOpen(true)
                }}
                aria-label="แลกเวร OT"
                className="relative min-h-[2rem] py-1 px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition active:scale-95 cursor-pointer"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1px solid rgba(255, 90, 60, 0.22)',
                }}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>แลกเวร</span>
                {activeRoster.swaps.length > 0 && (
                  <span
                    className="ml-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-[0.65rem] font-bold flex items-center justify-center text-white tabular-nums"
                    style={{ background: 'var(--accent)' }}
                  >
                    {activeRoster.swaps.length}
                  </span>
                )}
              </button>
            )}

            {/* Device Owner & Dept Profile Button */}
            <button
              type="button"
              onClick={() => setOwnerSheetOpen(true)}
              aria-label="ตั้งค่าแผนกและเจ้าของเครื่อง"
              title={
                deviceOwner
                  ? `ประจำเครื่อง: ${deviceOwner.name}`
                  : 'ตั้งค่าแผนกและเจ้าของเครื่อง'
              }
              className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer shrink-0"
              style={
                ownerMember
                  ? {
                      backgroundColor: ownerMember.avatarColor,
                      color: '#FFFFFF',
                    }
                  : {
                      background: 'var(--bg-surface-soft)',
                      color: 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }
              }
            >
              {ownerMember ? (
                <span className="text-[0.7rem] font-bold">{ownerMember.initials}</span>
              ) : (
                <UserCircle2 className="w-4 h-4" />
              )}
            </button>

            {/* Manual Cloud Refresh Button (when Firebase connected) */}
            {firebaseUrl && (
              <button
                type="button"
                disabled={syncStatus === 'syncing'}
                onClick={() => void handleManualSync()}
                aria-label="รีเฟรชข้อมูลจากคลาวด์"
                title="รีเฟรชข้อมูลจากคลาวด์"
                className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer shrink-0 disabled:opacity-60"
                style={{
                  background:
                    syncStatus === 'error'
                      ? 'rgba(244,63,94,0.14)'
                      : 'rgba(16,185,129,0.14)',
                  color: syncStatus === 'error' ? '#E11D48' : '#059669',
                }}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
              </button>
            )}

            {/* Upload Icon Button */}
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              aria-label="อัพโหลดไฟล์"
              title="อัพโหลดไฟล์"
              className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer shrink-0"
              style={{
                background: 'var(--bg-surface-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Upload className="w-3.5 h-3.5" />
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              aria-label="สลับโหมดสี"
              className="w-8 h-8 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer shrink-0"
              style={{
                background: 'var(--bg-surface-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>
        </div>

        {/* Active Roster Month Selector & Staff Filter Pills */}
        {activeRoster ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={() => setMonthPickerOpen(true)}
                className="inline-flex items-center gap-1.5 text-left active:opacity-75 transition cursor-pointer group min-w-0"
              >
                <h1 className="text-[1.375rem] font-bold tracking-tight leading-tight">
                  {activeRoster.monthName}{' '}
                  <span style={{ color: 'var(--text-tertiary)' }} className="font-semibold">
                    {activeRoster.yearBE}
                  </span>
                </h1>
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: 'var(--bg-surface-soft)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </span>
              </button>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                <button
                  type="button"
                  onClick={() => handleOpenAddEvent(selectedDay)}
                  aria-label="ประชุมและอีเวนต์"
                  className="min-h-[1.85rem] py-1 px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition active:scale-95 cursor-pointer"
                  style={{
                    background:
                      theme === 'dark' ? 'rgba(139, 92, 246, 0.2)' : '#F3E8FF',
                    color: theme === 'dark' ? '#C4B5FD' : '#6D28D9',
                    border: '1px solid rgba(124, 58, 237, 0.22)',
                  }}
                >
                  <CalendarClock className="w-3 h-3" />
                  <span>ประชุม</span>
                  {monthEvents.length > 0 && (
                    <span
                      className="min-w-[15px] h-[15px] px-1 rounded-full text-[0.625rem] font-bold flex items-center justify-center text-white tabular-nums"
                      style={{ background: '#7C3AED' }}
                    >
                      {monthEvents.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setLeaveSheetOpen(true)}
                  aria-label="จัดการวันลา"
                  className="min-h-[1.85rem] py-1 px-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition active:scale-95 cursor-pointer"
                  style={{
                    background: 'rgba(244, 63, 94, 0.12)',
                    color: theme === 'dark' ? '#FDA4AF' : '#BE123C',
                    border: '1px solid rgba(244, 63, 94, 0.22)',
                  }}
                >
                  <Umbrella className="w-3 h-3" />
                  <span>วันลา</span>
                </button>
                {departmentRosters.length > 1 ? (
                  <>
                    <button
                      type="button"
                      disabled={!canPrevMonth}
                      onClick={() =>
                        canPrevMonth &&
                        setActiveRosterId(departmentRosters[activeIdx - 1].id)
                      }
                      aria-label="เดือนก่อนหน้า"
                      className="w-7 h-7 rounded-full flex items-center justify-center disabled:opacity-25 active:scale-90 cursor-pointer"
                      style={{ background: 'var(--bg-surface-soft)' }}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={!canNextMonth}
                      onClick={() =>
                        canNextMonth &&
                        setActiveRosterId(departmentRosters[activeIdx + 1].id)
                      }
                      aria-label="เดือนถัดไป"
                      className="w-7 h-7 rounded-full flex items-center justify-center disabled:opacity-25 active:scale-90 cursor-pointer"
                      style={{ background: 'var(--bg-surface-soft)' }}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <span
                    className="text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums"
                    style={{
                      background: 'var(--bg-surface-soft)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {activeRoster.grandTotalShifts} เวร
                  </span>
                )}
              </div>
            </div>

            {/* Horizontal Staff Filter Pills with Spring Highlight */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
              <button
                type="button"
                onClick={() => setSelectedStaffId(null)}
                className="relative px-3 py-1.5 rounded-full text-[0.8125rem] font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                style={{
                  color: selectedStaffId === null ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {selectedStaffId === null && (
                  <motion.span
                    layoutId="staffFilterPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full"
                    style={{ background: 'var(--text-primary)' }}
                  />
                )}
                <span
                  className="relative z-10"
                  style={
                    selectedStaffId === null ? { color: 'var(--bg-surface)' } : undefined
                  }
                >
                  ทุกคน ({activeRoster.staff.length})
                </span>
              </button>

              {activeRoster.staff.map((member) => {
                const active = selectedStaffId === member.id
                const isOwner =
                  deviceOwner !== null && deviceOwner.name.trim() === member.name.trim()
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedStaffId(active ? null : member.id)}
                    className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[0.8125rem] font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                    style={{
                      background: active ? 'transparent' : 'var(--bg-surface-soft)',
                      color: active ? 'var(--bg-surface)' : 'var(--text-primary)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="staffFilterPill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full"
                        style={{ background: 'var(--text-primary)' }}
                      />
                    )}
                    <span
                      className="relative z-10 w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: member.avatarColor }}
                    />
                    <span className="relative z-10">{member.shortName}</span>
                    {isOwner && (
                      <span
                        className="relative z-10 text-[0.65rem] font-bold px-1.5 py-[1px] rounded-full leading-tight"
                        style={{
                          background: active ? 'var(--accent)' : 'var(--accent-soft)',
                          color: active ? '#FFFFFF' : 'var(--accent)',
                        }}
                      >
                        ฉัน
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <div className="pt-0.5">
            <h1 className="text-[1.375rem] font-bold tracking-tight leading-tight">
              {activeDeptInfo.name}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {activeDeptInfo.subtitle}
            </p>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 pt-3.5 pb-28">
        {activeRoster ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeRoster.id}-${activeTab}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              {activeTab === 'calendar' && (
                <CalendarView
                  roster={activeRoster}
                  events={monthEvents}
                  selectedStaffId={selectedStaffId}
                  selectedDay={selectedDay}
                  todayDay={todayDay}
                  theme={theme}
                  fontScale={fontScale}
                  onSelectDay={setSelectedDay}
                  onOpenDayDetail={(d) => {
                    setSelectedDay(d)
                    setDetailDay(d)
                  }}
                  onRequestSwap={handleRequestSwap}
                  onOpenLeaveManager={() => setLeaveSheetOpen(true)}
                  onOpenAddEvent={handleOpenAddEvent}
                  onEditEvent={handleOpenEditEvent}
                />
              )}

              {activeTab === 'timeline' && (
                <TimelineView
                  roster={activeRoster}
                  events={monthEvents}
                  selectedStaffId={selectedStaffId}
                  todayDay={todayDay}
                  theme={theme}
                  onOpenDayDetail={(d) => {
                    setSelectedDay(d)
                    setDetailDay(d)
                  }}
                />
              )}

              {activeTab === 'matrix' && (
                <MatrixView
                  roster={activeRoster}
                  selectedStaffId={selectedStaffId}
                  todayDay={todayDay}
                  theme={theme}
                  onOpenDayDetail={(d) => {
                    setSelectedDay(d)
                    setDetailDay(d)
                  }}
                />
              )}

              {activeTab === 'recap' && (
                <RecapView
                  roster={activeRoster}
                  selectedStaffId={selectedStaffId}
                  theme={theme}
                  onOpenDayDetail={(d) => {
                    setSelectedDay(d)
                    setDetailDay(d)
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          /* Clean Empty State for Department Without Uploaded Roster */
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="surface-card rounded-[28px] p-6 text-center space-y-4 mt-4"
          >
            <div
              className="w-16 h-16 rounded-[22px] mx-auto flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <DeptIcon className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold">
                ยังไม่มีตารางเวรของแผนก {activeDeptInfo.name}
              </h2>
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                อัพโหลดไฟล์ Excel (.xlsx / .xls) หรือ CSV ของแผนก {activeDeptInfo.name}{' '}
                เพื่อดูตารางเวร แลกเวร OT และจัดการวันลาได้ทันที
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setUploadOpen(true)}
                className="w-full py-3.5 rounded-[18px] text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #FF6E51 0%, #F24829 100%)',
                  boxShadow: '0 8px 20px rgba(242, 72, 41, 0.3)',
                }}
              >
                <Upload className="w-4 h-4" />
                <span>+ อัพโหลดไฟล์ตารางเวร (.csv / .xlsx)</span>
              </motion.button>
              <button
                type="button"
                onClick={() => handleSelectDepartment(otherDepartment)}
                className="w-full py-3 rounded-[16px] text-xs font-semibold cursor-pointer active:scale-[0.98] transition"
                style={{
                  background: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)',
                }}
              >
                สลับไปดูแผนก {otherDeptInfo.name}
              </button>
            </div>
          </motion.div>
        )}
      </main>

      {/* Floating Morphing Bottom Pill Dock */}
      <BottomDock
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onUploadClick={() => setUploadOpen(true)}
      />

      {/* Sheets & Full-Screen Modals */}
      {activeRoster && (
        <>
          <DayDetailSheet
            open={detailDay !== null}
            roster={activeRoster}
            events={monthEvents}
            day={detailDay}
            todayDay={todayDay}
            theme={theme}
            onClose={() => setDetailDay(null)}
            onChangeDay={(d) => {
              setDetailDay(d)
              setSelectedDay(d)
            }}
            onRequestSwap={handleRequestSwap}
            onToggleLeave={handleToggleLeave}
            onAddEvent={handleOpenAddEvent}
            onEditEvent={handleOpenEditEvent}
            onDeleteEvent={handleDeleteEvent}
          />

          <EventSheet
            open={eventSheetOpen}
            roster={activeRoster}
            events={monthEvents}
            activeDepartment={activeDepartment}
            initialDay={eventSheetDay}
            editingEvent={editingEvent}
            theme={theme}
            createdByName={ownerMember?.shortName ?? deviceOwner?.shortName}
            onClose={() => {
              setEventSheetOpen(false)
              setEditingEvent(null)
            }}
            onSaveEvent={handleSaveEvent}
            onDeleteEvent={handleDeleteEvent}
          />

          <LeaveSheet
            open={leaveSheetOpen}
            roster={activeRoster}
            theme={theme}
            fontScale={fontScale}
            defaultStaffId={selectedStaffId ?? ownerMember?.id ?? null}
            onClose={() => setLeaveSheetOpen(false)}
            onToggleLeave={handleToggleLeave}
          />

          <SwapSheet
            open={swapSheetOpen}
            roster={activeRoster}
            theme={theme}
            defaultStaffId={selectedStaffId ?? ownerMember?.id ?? null}
            prefill={swapPrefill}
            onClose={() => {
              setSwapSheetOpen(false)
              setSwapPrefill(null)
            }}
            onExecuteSwap={handleExecuteSwap}
            onRevertSwap={handleRevertSwap}
          />

          <MonthSwitcherSheet
            open={monthPickerOpen}
            rosters={departmentRosters}
            activeRosterId={activeRoster.id}
            onClose={() => setMonthPickerOpen(false)}
            onSelectRoster={setActiveRosterId}
            onDeleteRoster={handleDeleteRoster}
            onOpenUpload={() => setUploadOpen(true)}
          />
        </>
      )}

      <OwnerSetupSheet
        open={ownerSheetOpen}
        staff={activeRoster?.staff ?? []}
        activeDepartment={activeDepartment}
        departmentRosterCounts={departmentRosterCounts}
        currentOwner={deviceOwner}
        isFirstTime={isFirstOnboarding}
        fontScale={fontScale}
        firebaseUrl={firebaseUrl}
        syncStatus={syncStatus}
        lastSyncedAt={lastSyncedAt}
        onConnectFirebase={handleConnectFirebase}
        onDisconnectFirebase={handleDisconnectFirebase}
        onManualSync={handleManualSync}
        onSelectDepartment={handleSelectDepartment}
        onOpenUploadForDepartment={() => setUploadOpen(true)}
        onChangeFontScale={setFontScale}
        onSelectOwner={handleSelectOwner}
        onClose={handleCloseOwnerSheet}
      />

      <UploadSheet
        open={uploadOpen}
        defaultDepartment={activeDepartment}
        onClose={() => setUploadOpen(false)}
        onImportRosters={handleImportRosters}
      />

      {/* Floating Success Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.95 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full flex items-center gap-2 text-xs font-semibold text-white shadow-xl"
            style={{ background: '#18171F' }}
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="whitespace-nowrap">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App

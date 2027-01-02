import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  Check,
  Cloud,
  CloudOff,
  FlaskConical,
  RefreshCw,
  Sparkles,
  Type,
  Upload,
  Users,
} from 'lucide-react'
import {
  DEPARTMENTS,
  type DepartmentId,
  type DeviceOwner,
  type FontScaleMode,
  type StaffMember,
  type SyncStatus,
} from '../types/roster'
import { DEFAULT_FIREBASE_DB_URL } from '../config/cloudConfig'
import { BottomSheet } from './BottomSheet'

interface OwnerSetupSheetProps {
  open: boolean
  staff: StaffMember[]
  activeDepartment: DepartmentId
  departmentRosterCounts: Record<DepartmentId, number>
  currentOwner: DeviceOwner | null
  isFirstTime: boolean
  fontScale: FontScaleMode
  firebaseUrl: string
  syncStatus: SyncStatus
  lastSyncedAt: string | null
  onConnectFirebase: (url: string) => Promise<void>
  onDisconnectFirebase: () => void
  onManualSync: () => Promise<void>
  onSelectDepartment: (dept: DepartmentId) => void
  onOpenUploadForDepartment: () => void
  onChangeFontScale: (scale: FontScaleMode) => void
  onSelectOwner: (owner: DeviceOwner | null) => void
  onClose: () => void
}

const FONT_SCALE_OPTIONS: { id: FontScaleMode; label: string; sample: string }[] = [
  { id: 'auto', label: 'ปกติ', sample: 'ก' },
  { id: 'lg', label: 'ใหญ่', sample: 'ก' },
  { id: 'xl', label: 'ใหญ่พิเศษ', sample: 'ก' },
]

export const OwnerSetupSheet: React.FC<OwnerSetupSheetProps> = ({
  open,
  staff,
  activeDepartment,
  departmentRosterCounts,
  currentOwner,
  isFirstTime,
  fontScale,
  firebaseUrl,
  syncStatus,
  lastSyncedAt,
  onConnectFirebase,
  onDisconnectFirebase,
  onManualSync,
  onSelectDepartment,
  onOpenUploadForDepartment,
  onChangeFontScale,
  onSelectOwner,
  onClose,
}) => {
  const activeDeptInfo =
    DEPARTMENTS.find((d) => d.id === activeDepartment) ?? DEPARTMENTS[0]
  const [urlDraft, setUrlDraft] = useState(firebaseUrl || DEFAULT_FIREBASE_DB_URL)
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    if (open) {
      setUrlDraft(firebaseUrl || DEFAULT_FIREBASE_DB_URL)
      setCloudError(null)
    }
  }, [open, firebaseUrl])

  const handleConnect = async () => {
    setCloudError(null)
    setConnecting(true)
    try {
      await onConnectFirebase(urlDraft)
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'เชื่อมต่อไม่สำเร็จ')
    } finally {
      setConnecting(false)
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isFirstTime ? 'เลือกแผนกและชื่อประจำเครื่อง' : 'ตั้งค่าแผนกและประจำเครื่อง'}
      subtitle="เลือกแผนกที่ปฏิบัติงานและชื่อของคุณ ระบบจะจำไว้ทุกครั้งที่เปิดแอป"
    >
      <div className="space-y-4">
        {/* Department Selection */}
        <section className="space-y-2">
          <div
            className="text-sm font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            1. เลือกแผนก
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEPARTMENTS.map((dept) => {
              const active = dept.id === activeDepartment
              const count = departmentRosterCounts[dept.id] ?? 0
              const Icon = dept.id === 'radiology' ? Activity : FlaskConical
              return (
                <motion.button
                  key={dept.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onSelectDepartment(dept.id)}
                  className="text-left rounded-[18px] p-3 flex flex-col gap-1.5 cursor-pointer transition-colors"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                    border: active
                      ? '1.5px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-8 h-8 rounded-[11px] flex items-center justify-center shrink-0"
                      style={{
                        background: active ? 'var(--accent)' : 'var(--bg-surface)',
                        color: active ? '#FFFFFF' : 'var(--text-secondary)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    {active && (
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: 'var(--accent)', color: '#FFFFFF' }}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div
                    className="text-[0.875rem] font-bold leading-snug"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {dept.name}
                  </div>
                  <div
                    className="text-xs leading-tight"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {count > 0 ? `${count} เดือน` : 'ยังไม่มีไฟล์'}
                  </div>
                </motion.button>
              )
            })}
          </div>
        </section>

        {/* Font Size Preference for Accessibility */}
        <section
          className="rounded-[18px] p-3 space-y-2"
          style={{
            background: 'var(--bg-surface-soft)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            <Type className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>ขนาดตัวอักษร</span>
          </div>
          <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
            ขยายอัตโนมัติตามการตั้งค่ามือถือ หรือเลือกขยายเพิ่มได้ที่นี่
          </p>
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            {FONT_SCALE_OPTIONS.map((opt) => {
              const active = fontScale === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeFontScale(opt.id)}
                  className="py-2 px-2 rounded-[13px] text-xs font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition active:scale-95"
                  style={{
                    background: active ? 'var(--text-primary)' : 'var(--bg-surface)',
                    color: active ? 'var(--bg-surface)' : 'var(--text-primary)',
                    border: active
                      ? '1px solid var(--text-primary)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <span
                    className="font-bold leading-none"
                    style={{
                      fontSize:
                        opt.id === 'xl'
                          ? '1.25rem'
                          : opt.id === 'lg'
                            ? '1.05rem'
                            : '0.875rem',
                    }}
                  >
                    {opt.sample}
                  </span>
                  <span>{opt.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Cloud Sync (Firebase Realtime Database) */}
        <section
          className="rounded-[18px] p-3 space-y-2.5"
          style={{
            background: 'var(--bg-surface-soft)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-sm font-bold">
              {firebaseUrl ? (
                <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
              ) : (
                <CloudOff className="w-4 h-4 shrink-0" style={{ color: 'var(--text-tertiary)' }} />
              )}
              <span>ซิงก์ข้อมูลข้ามเครื่อง (Firebase)</span>
            </div>
            <span
              className="text-[0.6875rem] font-bold px-2 py-0.5 rounded-full shrink-0"
              style={
                firebaseUrl
                  ? syncStatus === 'error'
                    ? { background: 'rgba(244,63,94,0.14)', color: '#E11D48' }
                    : syncStatus === 'syncing'
                      ? { background: 'rgba(14,165,233,0.14)', color: '#0284C7' }
                      : { background: 'rgba(16,185,129,0.16)', color: '#059669' }
                  : { background: 'var(--bg-surface)', color: 'var(--text-tertiary)' }
              }
            >
              {firebaseUrl
                ? syncStatus === 'error'
                  ? 'ซิงก์พลาด'
                  : syncStatus === 'syncing'
                    ? 'กำลังซิงก์...'
                    : 'เชื่อมต่อแล้ว'
                : 'เฉพาะเครื่องนี้'}
            </span>
          </div>

          <p className="text-xs leading-snug" style={{ color: 'var(--text-secondary)' }}>
            เมื่อเชื่อมแล้ว ใครอัพโหลดตารางเวร / เพิ่มประชุม / แลกเวร / แจ้งลา คนอื่นกดรีเฟรชจะเห็นเหมือนกันทุกเครื่อง
          </p>

          {firebaseUrl ? (
            <div className="space-y-2">
              <div
                className="text-[0.7rem] rounded-[12px] px-2.5 py-2 truncate font-mono"
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {firebaseUrl}
              </div>
              {lastSyncedAt && (
                <div className="text-[0.6875rem]" style={{ color: 'var(--text-tertiary)' }}>
                  ซิงก์ล่าสุด:{' '}
                  {new Date(lastSyncedAt).toLocaleTimeString('th-TH', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => void onManualSync()}
                  className="flex-1 py-2 px-3 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition disabled:opacity-50"
                  style={{
                    background: 'var(--text-primary)',
                    color: 'var(--bg-surface)',
                  }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  รีเฟรชจากคลาวด์
                </button>
                <button
                  type="button"
                  onClick={onDisconnectFirebase}
                  className="py-2 px-3 rounded-[12px] text-xs font-semibold cursor-pointer active:scale-95 transition"
                  style={{
                    background: 'rgba(244, 63, 94, 0.12)',
                    color: '#E11D48',
                  }}
                >
                  ตัดเชื่อมต่อ
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => {
                  setUrlDraft(e.target.value)
                  setCloudError(null)
                }}
                placeholder="https://xxx-default-rtdb.firebasedatabase.app"
                className="w-full rounded-[12px] px-3 py-2 text-xs outline-none font-mono"
                style={{
                  background: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
              {cloudError && (
                <div className="text-xs text-rose-600">{cloudError}</div>
              )}
              <button
                type="button"
                disabled={!urlDraft.trim() || connecting}
                onClick={() => void handleConnect()}
                className="w-full py-2.5 rounded-[12px] text-xs font-bold text-white cursor-pointer active:scale-95 transition disabled:opacity-45"
                style={{
                  background: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)',
                }}
              >
                {connecting ? 'กำลังเชื่อมต่อ...' : 'เชื่อมต่อและซิงก์ข้อมูล'}
              </button>
            </div>
          )}
        </section>

        {/* Staff Selection for Chosen Department */}
        <section className="space-y-2.5">
          <div
            className="text-sm font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            2. เลือกชื่อของคุณประจำเครื่อง ({activeDeptInfo.shortName})
          </div>

          {staff.length > 0 ? (
            <>
              <div
                className="rounded-[16px] px-3.5 py-2.5 flex items-center gap-2 text-xs"
                style={{
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  เปลี่ยนแผนกหรือชื่อได้ทุกเมื่อจากปุ่มมุมซ้ายบนหรือโปรไฟล์ด้านบน
                </span>
              </div>

              <div className="space-y-2">
                {staff.map((member) => {
                  const isSelected =
                    currentOwner !== null &&
                    currentOwner.name.trim() === member.name.trim()

                  return (
                    <motion.button
                      key={member.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() =>
                        onSelectOwner({
                          name: member.name,
                          shortName: member.shortName,
                        })
                      }
                      className="w-full text-left rounded-[20px] p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      style={{
                        background: isSelected
                          ? 'var(--accent-soft)'
                          : 'var(--bg-surface-soft)',
                        border: isSelected
                          ? '1.5px solid var(--accent)'
                          : '1px solid var(--border-hairline)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                          style={{ backgroundColor: member.avatarColor }}
                        >
                          {member.initials}
                        </div>
                        <div className="min-w-0">
                          <div
                            className="text-[0.9375rem] font-bold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {member.name}
                          </div>
                          <div
                            className="text-xs truncate mt-0.5"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {member.role || 'เจ้าหน้าที่'}
                          </div>
                          <div
                            className="text-xs font-semibold mt-1 tabular-nums"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            {member.totalShifts} เวร · OT {member.otShifts}
                            {member.leaveDays > 0 ? ` · ลา ${member.leaveDays}` : ''}
                          </div>
                        </div>
                      </div>

                      {isSelected && (
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: 'var(--accent)', color: '#FFFFFF' }}
                        >
                          <Check className="w-4 h-4" />
                        </span>
                      )}
                    </motion.button>
                  )
                })}
              </div>

              <button
                type="button"
                onClick={() => onSelectOwner(null)}
                className="w-full py-3 rounded-[16px] text-[0.8125rem] font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition mt-1"
                style={{
                  background: 'var(--bg-surface-soft)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Users className="w-4 h-4" />
                <span>ดูทุกคนในแผนก (ไม่ระบุประจำเครื่อง)</span>
              </button>
            </>
          ) : (
            <div
              className="rounded-[20px] p-5 text-center space-y-3"
              style={{
                background: 'var(--bg-surface-soft)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="space-y-1">
                <div className="text-[0.9375rem] font-bold">
                  ยังไม่มีไฟล์ตารางเวรของแผนก {activeDeptInfo.name}
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  อัพโหลดไฟล์ .csv หรือ .xlsx ของแผนก {activeDeptInfo.name} เพื่อเริ่มใช้งานได้เลย
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenUploadForDepartment()
                  }}
                  className="w-full py-3 rounded-[16px] text-sm font-bold text-white flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
                  style={{
                    background: 'linear-gradient(135deg, #FF6E51 0%, #F24829 100%)',
                    boxShadow: '0 8px 20px rgba(242, 72, 41, 0.28)',
                  }}
                >
                  <Upload className="w-4 h-4" />
                  <span>+ อัพโหลดไฟล์ตารางเวรของแผนกนี้</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectOwner(null)}
                  className="w-full py-2.5 rounded-[14px] text-xs font-semibold cursor-pointer active:scale-[0.98] transition"
                  style={{
                    background: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  เข้าสู่หน้าแผนกนี้
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </BottomSheet>
  )
}

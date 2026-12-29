import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Activity,
  Upload,
  FileSpreadsheet,
  ClipboardPaste,
  CheckCircle2,
  AlertCircle,
  Download,
  FlaskConical,
  RotateCcw,
} from 'lucide-react'
import { SAMPLE_LAB_ROSTER_CSV, SAMPLE_ROSTER_CSV } from '../data/sampleRosterCsv'
import {
  DEPARTMENTS,
  type DepartmentId,
  type MonthlyRoster,
} from '../types/roster'
import { parseCsvText, parseRosterFile } from '../utils/rosterParser'
import { BottomSheet } from './BottomSheet'

interface UploadSheetProps {
  open: boolean
  defaultDepartment: DepartmentId
  onClose: () => void
  onImportRosters: (rosters: MonthlyRoster[]) => void
}

export const UploadSheet: React.FC<UploadSheetProps> = ({
  open,
  defaultDepartment,
  onClose,
  onImportRosters,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [mode, setMode] = useState<'file' | 'paste'>('file')
  const [targetDepartment, setTargetDepartment] = useState<DepartmentId>(defaultDepartment)
  const [isDragging, setIsDragging] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [previewRosters, setPreviewRosters] = useState<MonthlyRoster[]>([])
  const [isParsing, setIsParsing] = useState(false)

  useEffect(() => {
    if (open) {
      setTargetDepartment(defaultDepartment)
    }
  }, [open, defaultDepartment])

  const resetState = () => {
    setError(null)
    setPreviewRosters([])
    setPasteText('')
    setIsParsing(false)
  }

  const handleClose = () => {
    resetState()
    onClose()
  }

  const assignDepartment = (roster: MonthlyRoster, deptId: DepartmentId): MonthlyRoster => {
    const info = DEPARTMENTS.find((d) => d.id === deptId) ?? DEPARTMENTS[0]
    return {
      ...roster,
      id: `${roster.yearAD}-${String(roster.month).padStart(2, '0')}-${deptId}`,
      departmentId: deptId,
      department: info.name,
    }
  }

  const handleSwitchTargetDepartment = (deptId: DepartmentId) => {
    setTargetDepartment(deptId)
    setPreviewRosters((prev) => prev.map((r) => assignDepartment(r, deptId)))
  }

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (files.length === 0) return

    setError(null)
    setIsParsing(true)
    const parsed: MonthlyRoster[] = []
    const errors: string[] = []

    for (const file of files) {
      try {
        const roster = await parseRosterFile(file, targetDepartment)
        parsed.push(assignDepartment(roster, targetDepartment))
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้'}`)
      }
    }

    setIsParsing(false)
    if (errors.length > 0) {
      setError(errors.join('\n'))
    }
    if (parsed.length > 0) {
      setPreviewRosters(parsed)
    }
  }

  const handleParsePaste = () => {
    if (!pasteText.trim()) {
      setError('กรุณาวางข้อมูล CSV ของตารางเวรก่อนครับ')
      return
    }
    setError(null)
    try {
      const roster = parseCsvText(pasteText, 'วางข้อมูล-ตารางเวร.csv', targetDepartment)
      setPreviewRosters([assignDepartment(roster, targetDepartment)])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'รูปแบบข้อมูลไม่ถูกต้อง')
    }
  }

  const handleConfirmImport = () => {
    if (previewRosters.length === 0) return
    onImportRosters(previewRosters)
    handleClose()
  }

  const handleDownloadSample = () => {
    const isLab = targetDepartment === 'medtech'
    const csv = isLab ? SAMPLE_LAB_ROSTER_CSV : SAMPLE_ROSTER_CSV
    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = isLab
      ? 'ตัวอย่าง-ตารางเวร-LAB-รพ-ไม้แก่น-ธค2569.csv'
      : 'ตัวอย่าง-ตารางเวร-XRAY-รพ-ไม้แก่น-ธค2569.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleRestoreSample = () => {
    const isLab = targetDepartment === 'medtech'
    const csv = isLab ? SAMPLE_LAB_ROSTER_CSV : SAMPLE_ROSTER_CSV
    const fileName = isLab
      ? 'ตารางเวร-LAB-ธค-2569.csv'
      : 'ตารางเวร-XRAY-ธค-2569.csv'
    const sample = parseCsvText(csv, fileName, targetDepartment)
    onImportRosters([assignDepartment(sample, targetDepartment)])
    handleClose()
  }

  return (
    <BottomSheet
      open={open}
      onClose={handleClose}
      title="อัพโหลดตารางเวร"
      subtitle="รองรับไฟล์ .csv, .xlsx, .xls (อัพโหลดพร้อมกันหลายเดือนได้)"
    >
      <div className="space-y-4">
        {/* Target Department Selector */}
        <div className="space-y-1.5">
          <div
            className="text-xs font-bold"
            style={{ color: 'var(--text-secondary)' }}
          >
            แผนกที่จะบันทึก
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEPARTMENTS.map((dept) => {
              const active = targetDepartment === dept.id
              const Icon = dept.id === 'radiology' ? Activity : FlaskConical
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => handleSwitchTargetDepartment(dept.id)}
                  className="py-2 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95"
                  style={{
                    background: active ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
                    color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    border: active
                      ? '1.5px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{dept.name}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Segmented Control (Amie 1551272824 pattern) */}
        <div
          className="grid grid-cols-2 p-1 rounded-[16px]"
          style={{ background: 'var(--bg-surface-soft)' }}
        >
          {(
            [
              { id: 'file', label: 'เลือกไฟล์ CSV / Excel', icon: FileSpreadsheet },
              { id: 'paste', label: 'วางข้อความ CSV', icon: ClipboardPaste },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const active = mode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id)
                  setError(null)
                }}
                className="relative py-2 px-3 rounded-[12px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="uploadTabPill"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-[12px]"
                    style={{
                      background: 'var(--bg-surface)',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
                    }}
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* File Picker Zone */}
        {mode === 'file' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              if (e.dataTransfer.files) processFiles(e.dataTransfer.files)
            }}
            onClick={() => inputRef.current?.click()}
            className="rounded-[22px] p-6 text-center cursor-pointer transition-all"
            style={{
              background: isDragging ? 'var(--accent-soft)' : 'var(--bg-surface-soft)',
              border: `2px dashed ${isDragging ? 'var(--accent)' : 'var(--border-strong)'}`,
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) processFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <div
              className="w-12 h-12 rounded-[18px] mx-auto mb-3 flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Upload className="w-5 h-5" />
            </div>
            <div className="text-[0.9375rem] font-bold">
              {isParsing ? 'กำลังอ่านข้อมูลตารางเวร...' : 'แตะเพื่อเลือกไฟล์ หรือลากไฟล์มาวาง'}
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              อ่านอัตโนมัติทั้ง UTF-8 และ Excel ภาษาไทย (Windows-874 / .xlsx)
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={6}
              placeholder="วางข้อความ CSV ตารางเวรที่นี่ (ตั้งแต่บรรทัด โรงพยาบาลไม้แก่น ...)"
              className="w-full rounded-[18px] p-3.5 text-xs outline-none resize-none font-mono"
              style={{
                background: 'var(--bg-surface-soft)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-strong)',
              }}
            />
            <button
              type="button"
              onClick={handleParsePaste}
              className="w-full py-2.5 rounded-[14px] text-xs font-bold active:scale-[0.98] transition cursor-pointer"
              style={{
                background: 'var(--text-primary)',
                color: 'var(--bg-surface)',
              }}
            >
              ตรวจสอบข้อมูลที่วาง
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            className="rounded-[16px] p-3 flex items-start gap-2 text-xs whitespace-pre-line"
            style={{
              background: 'rgba(244, 63, 94, 0.12)',
              color: '#E11D48',
              border: '1px solid rgba(244, 63, 94, 0.25)',
            }}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Parsed Preview Cards */}
        {previewRosters.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2.5"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              พร้อมนำเข้า {previewRosters.length} เดือน
            </div>
            {previewRosters.map((r) => (
              <div
                key={r.id}
                className="rounded-[18px] p-3.5 flex items-center justify-between gap-2"
                style={{
                  background: 'var(--bg-surface-soft)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <div className="min-w-0">
                  <div className="text-[0.9375rem] font-bold truncate">
                    {r.monthName} {r.yearBE}
                  </div>
                  <div
                    className="text-xs truncate"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {r.hospital} · {r.department}
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="text-xs font-bold">{r.staff.length} คน</div>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {r.grandTotalShifts} เวร · {r.daysInMonth} วัน
                  </div>
                </div>
              </div>
            ))}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleConfirmImport}
              className="w-full py-3.5 rounded-[18px] text-sm font-bold text-white cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, #FF6E51 0%, #F24829 100%)',
                boxShadow: '0 8px 20px rgba(242, 72, 41, 0.32)',
              }}
            >
              เพิ่มลงตารางเวรทันที
            </motion.button>
          </motion.div>
        )}

        {/* Quick Utilities */}
        <div
          className="pt-3 flex items-center justify-between gap-2"
          style={{ borderTop: '1px solid var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={handleDownloadSample}
            className="flex-1 py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
            style={{
              background: 'var(--bg-surface-soft)',
              color: 'var(--text-secondary)',
            }}
          >
            <Download className="w-3.5 h-3.5" /> โหลดไฟล์ตัวอย่าง CSV
          </button>
          <button
            type="button"
            onClick={handleRestoreSample}
            className="flex-1 py-2.5 px-3 rounded-[14px] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition"
            style={{
              background: 'var(--bg-surface-soft)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> โหลดตัวอย่าง ธ.ค. 69
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}

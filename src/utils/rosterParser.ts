import Papa from 'papaparse'
import type {
  DayEntry,
  DepartmentId,
  MonthlyRoster,
  RosterDayHeader,
  ShiftLegendItem,
  ShiftPeriod,
  ShiftSwapRecord,
  ShiftToken,
  Signatory,
  StaffMember,
} from '../types/roster'

export function inferDepartmentId(
  text: string,
  fallback: DepartmentId = 'radiology'
): DepartmentId {
  if (/เทคนิคการแพทย์|ชันสูตร|พยาธิ|แล็บ|lab|medtech/i.test(text)) {
    return 'medtech'
  }
  if (/รังสี|x-?ray|radiology/i.test(text)) {
    return 'radiology'
  }
  return fallback
}

export const THAI_MONTHS = [
  { num: 1, full: 'มกราคม', short: 'ม.ค.' },
  { num: 2, full: 'กุมภาพันธ์', short: 'ก.พ.' },
  { num: 3, full: 'มีนาคม', short: 'มี.ค.' },
  { num: 4, full: 'เมษายน', short: 'เม.ย.' },
  { num: 5, full: 'พฤษภาคม', short: 'พ.ค.' },
  { num: 6, full: 'มิถุนายน', short: 'มิ.ย.' },
  { num: 7, full: 'กรกฎาคม', short: 'ก.ค.' },
  { num: 8, full: 'สิงหาคม', short: 'ส.ค.' },
  { num: 9, full: 'กันยายน', short: 'ก.ย.' },
  { num: 10, full: 'ตุลาคม', short: 'ต.ค.' },
  { num: 11, full: 'พฤศจิกายน', short: 'พ.ย.' },
  { num: 12, full: 'ธันวาคม', short: 'ธ.ค.' },
]

export const THAI_WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส']
export const THAI_WEEKDAYS_FULL = [
  'อาทิตย์',
  'จันทร์',
  'อังคาร',
  'พุธ',
  'พฤหัสบดี',
  'ศุกร์',
  'เสาร์',
]

const WEEKDAY_MAP: Record<string, number> = {
  อา: 0,
  อาทิตย์: 0,
  จ: 1,
  จันทร์: 1,
  อ: 2,
  อังคาร: 2,
  พ: 3,
  พุธ: 3,
  พฤ: 4,
  พฤหัส: 4,
  พฤหัสบดี: 4,
  ศ: 5,
  ศุกร์: 5,
  ส: 6,
  เสาร์: 6,
}

const AVATAR_COLORS = [
  '#FF6B57', // Amie coral
  '#3B82F6', // Crisp cobalt
  '#10B981', // Mint emerald
  '#8B5CF6', // Vivid violet
  '#F59E0B', // Warm amber
  '#EC4899', // Berry pink
  '#06B6D4', // Cyan
  '#6366F1', // Indigo
]

export interface ShiftVisualStyle {
  bg: string
  bgDark: string
  text: string
  textDark: string
  border: string
  borderDark: string
  dot: string
  label: string
}

const OT_PALETTES: Omit<ShiftVisualStyle, 'label'>[] = [
  {
    // Amber
    bg: '#FEF3C7',
    bgDark: 'rgba(245, 158, 11, 0.18)',
    text: '#B45309',
    textDark: '#FCD34D',
    border: '#FDE68A',
    borderDark: 'rgba(245, 158, 11, 0.36)',
    dot: '#F59E0B',
  },
  {
    // Orange
    bg: '#FFEDD5',
    bgDark: 'rgba(249, 115, 22, 0.18)',
    text: '#C2410C',
    textDark: '#FDBA74',
    border: '#FED7AA',
    borderDark: 'rgba(249, 115, 22, 0.36)',
    dot: '#F97316',
  },
  {
    // Indigo
    bg: '#E0E7FF',
    bgDark: 'rgba(99, 102, 241, 0.2)',
    text: '#4338CA',
    textDark: '#A5B4FC',
    border: '#C7D2FE',
    borderDark: 'rgba(99, 102, 241, 0.38)',
    dot: '#6366F1',
  },
  {
    // Violet
    bg: '#EDE9FE',
    bgDark: 'rgba(139, 92, 246, 0.2)',
    text: '#6D28D9',
    textDark: '#C4B5FD',
    border: '#DDD6FE',
    borderDark: 'rgba(139, 92, 246, 0.38)',
    dot: '#8B5CF6',
  },
  {
    // Fuchsia
    bg: '#FAE8FF',
    bgDark: 'rgba(217, 70, 239, 0.18)',
    text: '#A21CAF',
    textDark: '#F0ABFC',
    border: '#F5D0FE',
    borderDark: 'rgba(217, 70, 239, 0.36)',
    dot: '#D946EF',
  },
  {
    // Emerald
    bg: '#ECFDF5',
    bgDark: 'rgba(16, 185, 129, 0.18)',
    text: '#047857',
    textDark: '#6EE7B7',
    border: '#A7F3D0',
    borderDark: 'rgba(16, 185, 129, 0.36)',
    dot: '#10B981',
  },
  {
    // Cyan
    bg: '#ECFEFF',
    bgDark: 'rgba(6, 182, 212, 0.18)',
    text: '#0E7490',
    textDark: '#67E8F9',
    border: '#A5F3FC',
    borderDark: 'rgba(6, 182, 212, 0.36)',
    dot: '#06B6D4',
  },
  {
    // Pink
    bg: '#FDF2F8',
    bgDark: 'rgba(236, 72, 153, 0.18)',
    text: '#BE185D',
    textDark: '#F9A8D4',
    border: '#FBCFE8',
    borderDark: 'rgba(236, 72, 153, 0.36)',
    dot: '#EC4899',
  },
]

function hashShiftCode(code: string): number {
  let hash = 2166136261
  for (let i = 0; i < code.length; i++) {
    hash ^= code.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

export function getShiftStyle(
  code: string,
  isLeave = false,
  isOT?: boolean
): ShiftVisualStyle {
  const trimmed = code.trim()
  const c = trimmed.toUpperCase()
  if (isLeave || c === 'ล' || c === '[ล]') {
    return {
      bg: '#FFF1F2',
      bgDark: 'rgba(244, 63, 94, 0.18)',
      text: '#BE123C',
      textDark: '#FDA4AF',
      border: '#FECDD3',
      borderDark: 'rgba(244, 63, 94, 0.35)',
      dot: '#F43F5E',
      label: 'ลาหยุด',
    }
  }
  // Normal shift (dynamically determined from legend, or plain ช / ปกติ fallback)
  if (isOT === false || (isOT === undefined && (c === 'ช' || c === 'ปกติ'))) {
    // Distinct Teal palette for non-morning normal shifts (e.g., LAB บF 20:30-22:30 ปกติ)
    if (c !== 'ช' && c !== 'ปกติ') {
      return {
        bg: '#F0FDFA',
        bgDark: 'rgba(20, 184, 166, 0.18)',
        text: '#0F766E',
        textDark: '#5EEAD4',
        border: '#99F6E4',
        borderDark: 'rgba(20, 184, 166, 0.36)',
        dot: '#14B8A6',
        label: trimmed,
      }
    }
    return {
      bg: '#E8F4FD',
      bgDark: 'rgba(56, 189, 248, 0.16)',
      text: '#0369A1',
      textDark: '#7DD3FC',
      border: '#BAE6FD',
      borderDark: 'rgba(56, 189, 248, 0.32)',
      dot: '#0EA5E9',
      label: trimmed,
    }
  }
  // Morning OT shifts use warm hues; afternoon OT shifts use cool/vivid hues; others use full palette
  const morningOT = [OT_PALETTES[0], OT_PALETTES[1], OT_PALETTES[7]]
  const afternoonOT = [OT_PALETTES[2], OT_PALETTES[3], OT_PALETTES[4]]
  const pool = c.startsWith('ช')
    ? morningOT
    : c.startsWith('บ')
      ? afternoonOT
      : OT_PALETTES
  const palette = pool[hashShiftCode(c) % pool.length]
  return {
    ...palette,
    label: trimmed,
  }
}

function classifyPeriod(code: string): ShiftPeriod {
  const c = code.trim()
  if (c === 'ล' || c === '[ล]') return 'leave'
  if (c.startsWith('ช')) return 'morning'
  if (c.startsWith('บ')) return 'afternoon'
  if (c.startsWith('ด')) return 'night'
  return 'other'
}

function isShiftOT(code: string, legendMap: Map<string, ShiftLegendItem>): boolean {
  const item = legendMap.get(code) ?? legendMap.get(code.toUpperCase())
  if (item) return item.isOT
  const trimmed = code.trim()
  if (trimmed === 'ช' || trimmed === 'ปกติ' || trimmed === 'ล' || trimmed === '[ล]') {
    return false
  }
  return /x\d|\*|\+|ot/i.test(trimmed)
}

export function isTokenSwappable(token: ShiftToken): boolean {
  return !token.isLeave && token.isOT
}

function isMorningNormalShift(token: ShiftToken): boolean {
  const c = token.code.trim()
  return (
    !token.isLeave &&
    !token.isOT &&
    (token.period === 'morning' || c === 'ช' || c === 'ปกติ')
  )
}

export function normalizeLeaveEntry(entry: DayEntry): DayEntry {
  if (!entry.tokens || !entry.tokens.some((t) => t.isLeave)) {
    return entry
  }

  const morningNormal: ShiftToken[] = []
  const leaveTokens: ShiftToken[] = []
  const otherTokens: ShiftToken[] = []

  for (const tok of entry.tokens) {
    if (tok.isLeave) {
      leaveTokens.push(tok)
    } else if (isMorningNormalShift(tok)) {
      morningNormal.push(tok)
    } else {
      otherTokens.push(tok)
    }
  }

  if (morningNormal.length > 0) {
    const existing = entry.suppressedTokens ? [...entry.suppressedTokens] : []
    for (const tok of morningNormal) {
      if (!existing.some((e) => e.code === tok.code && e.isOT === tok.isOT)) {
        existing.push(tok)
      }
    }
    entry.suppressedTokens = existing
  }

  // Show leave badge first, followed by any non-morning/OT tokens
  entry.tokens = [...leaveTokens, ...otherTokens]
  entry.hasLeave = true
  entry.hasOT = entry.tokens.some((t) => isTokenSwappable(t))
  entry.isOff = entry.tokens.length === 0
  entry.raw = formatDayRaw(entry.tokens)
  return entry
}

function extractShortName(fullName: string): string {
  const cleaned = fullName
    .replace(/^(นางสาว|นาง|นาย|น\.ส\.|พญ\.|นพ\.|ทพ\.|ทพญ\.|ภก\.|ภญ\.|ว่าที่\s*ร\.ต\.)\s*/u, '')
    .trim()
  const parts = cleaned.split(/\s+/)
  return parts[0] || fullName
}

function extractInitials(fullName: string): string {
  const shortName = extractShortName(fullName)
  // Strip Thai leading vowels for cleaner avatar badge if possible, else first 2 chars
  const chars = Array.from(shortName)
  return chars.slice(0, 2).join('')
}

function parseNumber(val: string | number | undefined): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0
  if (!val) return 0
  const cleaned = String(val).replace(/,/g, '').replace(/[^\d.-]/g, '')
  const parsed = parseFloat(cleaned)
  return Number.isFinite(parsed) ? parsed : 0
}

function parseThaiMonthYear(text: string): {
  month: number
  monthName: string
  monthShort: string
  yearBE: number
  yearAD: number
} {
  let month = new Date().getMonth() + 1
  let monthName = THAI_MONTHS[month - 1].full
  let monthShort = THAI_MONTHS[month - 1].short

  for (const m of THAI_MONTHS) {
    if (text.includes(m.full) || text.includes(m.short)) {
      month = m.num
      monthName = m.full
      monthShort = m.short
      break
    }
  }

  let yearBE = new Date().getFullYear() + 543
  const yearMatch = text.match(/(?:พ\.ศ\.?\s*)?(25\d{2}|26\d{2})/)
  if (yearMatch) {
    yearBE = parseInt(yearMatch[1], 10)
  } else {
    const adMatch = text.match(/(20\d{2})/)
    if (adMatch) {
      yearBE = parseInt(adMatch[1], 10) + 543
    }
  }

  const yearAD = yearBE - 543
  return { month, monthName, monthShort, yearBE, yearAD }
}

function parseCellTokens(
  rawValue: string,
  legendMap: Map<string, ShiftLegendItem>
): DayEntry & { raw: string } {
  const raw = rawValue.trim()
  if (!raw || raw === '-' || raw === '—') {
    return {
      day: 0,
      raw,
      tokens: [],
      hasLeave: false,
      hasOT: false,
      isOff: true,
    }
  }

  const tokens: ShiftToken[] = []
  let hasLeave = false

  // Split by "/" first, then inspect spaces & [ล] markers
  const slashParts = raw.split('/').map((s) => s.trim()).filter(Boolean)

  for (const part of slashParts) {
    const containsLeaveBracket = /\[ล\]/.test(part)
    const withoutLeave = part.replace(/\[ล\]/g, '').trim()

    if (withoutLeave) {
      const code = withoutLeave
      const legend = legendMap.get(code) ?? legendMap.get(code.toUpperCase())
      const canonicalCode = legend ? legend.code : code
      const isOT = isShiftOT(canonicalCode, legendMap)
      tokens.push({
        code: canonicalCode,
        baseCode: canonicalCode.replace(/X\d+|ot/gi, ''),
        isLeave: false,
        isOT,
        period: legend?.period ?? classifyPeriod(canonicalCode),
        timeRange: legend?.timeRange,
        description: legend?.description,
      })
    }

    if (containsLeaveBracket || part === 'ล') {
      hasLeave = true
      tokens.push({
        code: 'ล',
        baseCode: 'ล',
        isLeave: true,
        isOT: false,
        period: 'leave',
        description: 'ลาหยุด / ลากิจ / ลาพักผ่อน',
      })
    }
  }

  const hasOT = tokens.some((t) => t.isOT)
  return normalizeLeaveEntry({
    day: 0,
    raw,
    tokens,
    hasLeave,
    hasOT,
    isOff: tokens.length === 0,
  })
}

function parseSignatories(rows: string[][], startRow: number): Signatory[] {
  const signatories: Signatory[] = []
  for (let r = startRow; r < rows.length; r++) {
    for (const cell of rows[r]) {
      const text = (cell || '').trim()
      if (!text) continue
      if (
        text.includes('ผู้จัดเวร') ||
        text.includes('ผู้ตรวจสอบ') ||
        text.includes('ผู้อนุมัติ') ||
        text.includes('หัวหน้า')
      ) {
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
        const roleLine = lines[0]?.replace(/^\.+/, '').trim() || 'ผู้รับผิดชอบ'
        const nameLine = (lines[1] || '').replace(/^\(|\)$/g, '').trim()
        const posLine = (lines[2] || '').replace(/^ตำแหน่ง\s*/, '').trim()
        signatories.push({
          role: roleLine,
          name: nameLine || '-',
          position: posLine || '',
        })
      }
    }
  }
  return signatories
}

export function parseRosterRows(
  rows: string[][],
  fileName = 'roster.csv',
  fallbackDepartmentId?: DepartmentId
): MonthlyRoster {
  const normalizedRows = rows.map((row) => row.map((cell) => (cell ?? '').toString()))

  // 1. Find header row containing "ลำดับ" or "ชื่อ" and day columns
  let headerRowIdx = -1
  for (let r = 0; r < Math.min(normalizedRows.length, 15); r++) {
    const joined = normalizedRows[r].join(' ')
    if (
      (joined.includes('ลำดับ') && joined.includes('ชื่อ')) ||
      (joined.includes('ชื่อ') && normalizedRows[r].some((c) => /^1(\s|\n)/.test(c.trim())))
    ) {
      headerRowIdx = r
      break
    }
  }

  if (headerRowIdx === -1) {
    throw new Error(
      'ไม่พบหัวตาราง (ลำดับ, ชื่อ - นามสกุล, วันที่ 1-31) กรุณาตรวจสอบรูปแบบไฟล์ตารางเวร'
    )
  }

  // 2. Extract top metadata lines above headerRowIdx
  const metaLines: string[] = []
  for (let r = 0; r < headerRowIdx; r++) {
    const firstNonEmpty = normalizedRows[r].find((c) => c.trim().length > 0)?.trim()
    if (firstNonEmpty) metaLines.push(firstNonEmpty)
  }

  const hospital = metaLines[0] || 'โรงพยาบาลไม้แก่น'
  const title = metaLines[1] || 'ตารางการปฏิบัติงาน'
  const department = metaLines[2] || 'งานรังสี'
  const dateRangeText =
    metaLines.find((l) => l.includes('วันที่') || THAI_MONTHS.some((m) => l.includes(m.full))) ||
    metaLines[3] ||
    ''

  const { month, monthName, monthShort, yearBE, yearAD } = parseThaiMonthYear(
    `${dateRangeText} ${fileName}`
  )

  // 3. Map columns in headerRow
  const headerRow = normalizedRows[headerRowIdx]
  let orderCol = 0
  let nameCol = 1
  let roleCol = 2
  let noteCol = -1
  let totalCol = -1
  let amountCol = -1
  const dayColMap: { col: number; day: number; weekdayShort: string }[] = []

  headerRow.forEach((cell, idx) => {
    const trimmed = cell.trim()
    if (trimmed === 'ลำดับ') orderCol = idx
    else if (trimmed.includes('ชื่อ')) nameCol = idx
    else if (trimmed.includes('ตำแหน่ง')) roleCol = idx
    else if (trimmed.includes('หมายเหตุ')) noteCol = idx
    else if (trimmed === 'รวม') totalCol = idx
    else if (trimmed.includes('จำนวนเงิน') || trimmed.includes('ค่าตอบแทน')) amountCol = idx
    else {
      const m = trimmed.match(/^(\d{1,2})(?:[\s\r\n]+([\u0E00-\u0E7FA-Za-z.]+))?$/)
      if (m) {
        const dayNum = parseInt(m[1], 10)
        if (dayNum >= 1 && dayNum <= 31) {
          dayColMap.push({
            col: idx,
            day: dayNum,
            weekdayShort: m[2] || '',
          })
        }
      }
    }
  })

  if (dayColMap.length < 28) {
    throw new Error(`พบคอลัมน์วันที่เพียง ${dayColMap.length} วัน กรุณาตรวจสอบไฟล์อีกครั้ง`)
  }

  const lastDayCol = dayColMap[dayColMap.length - 1].col
  const daysInMonth = dayColMap[dayColMap.length - 1].day

  // Determine first day of week from AD year & month, or fallback to day 1 weekday header
  let firstDayOfWeek = new Date(yearAD, month - 1, 1).getDay()
  if (dayColMap[0]?.weekdayShort && WEEKDAY_MAP[dayColMap[0].weekdayShort] !== undefined) {
    firstDayOfWeek = WEEKDAY_MAP[dayColMap[0].weekdayShort]
  }

  const dayHeaders: RosterDayHeader[] = dayColMap.map(({ day, weekdayShort }) => {
    const calculatedIndex = (firstDayOfWeek + (day - 1)) % 7
    const weekdayIndex =
      weekdayShort && WEEKDAY_MAP[weekdayShort] !== undefined
        ? WEEKDAY_MAP[weekdayShort]
        : calculatedIndex
    return {
      day,
      weekdayShort: weekdayShort || THAI_WEEKDAYS[weekdayIndex],
      weekdayIndex,
      isWeekend: weekdayIndex === 0 || weekdayIndex === 6,
    }
  })

  // Identify shift summary columns between noteCol (or lastDayCol) and totalCol
  const summaryStartCol = noteCol > lastDayCol ? noteCol + 1 : lastDayCol + 1
  const summaryEndCol = totalCol > summaryStartCol ? totalCol : headerRow.length
  const shiftSummaryCols: { col: number; code: string }[] = []
  for (let c = summaryStartCol; c < summaryEndCol; c++) {
    const code = headerRow[c]?.trim()
    if (code && code !== 'รวม' && !code.includes('จำนวนเงิน')) {
      shiftSummaryCols.push({ col: c, code })
    }
  }

  // 4. First scan below staff rows to parse legend so we can attach times/descriptions to tokens!
  const legend: ShiftLegendItem[] = []
  const legendMap = new Map<string, ShiftLegendItem>()

  let totalsRowIdx = -1
  for (let r = headerRowIdx + 1; r < normalizedRows.length; r++) {
    const row = normalizedRows[r]
    // Detect totals row ("รวม")
    if (
      totalsRowIdx === -1 &&
      row.some((c) => c.trim() === 'รวม') &&
      !row[nameCol]?.trim()
    ) {
      totalsRowIdx = r
      continue
    }

    // Detect legend lines e.g. "ช = - (08:30 - 16:30) ปกติ"
    const legendCellIdx = row.findIndex((c) => /^[^\s=]+\s*=\s*/.test(c.trim()))
    if (legendCellIdx !== -1 && r > headerRowIdx + 1) {
      const text = row[legendCellIdx].trim()
      const eqIdx = text.indexOf('=')
      const code = text.slice(0, eqIdx).trim()
      const desc = text.slice(eqIdx + 1).trim()
      const timeMatch = desc.match(/\(([^)]+)\)/)
      const timeRange = timeMatch ? timeMatch[1].trim() : ''
      const hasOTWord = /(?:^|[^a-zA-Z])OT(?:[^a-zA-Z]|$)|โอที|นอกเวลา/i.test(desc)
      const isNormalWord = desc.includes('ปกติ') && !hasOTWord
      const isOT = hasOTWord ? true : isNormalWord ? false : /x\d|\*|\+|ot/i.test(code)

      const dailyCounts: Record<number, number> = {}
      dayColMap.forEach(({ col, day }) => {
        dailyCounts[day] = parseNumber(row[col])
      })

      // Find total count cell (usually right after day columns, e.g. noteCol)
      const totalVal =
        noteCol >= 0 ? parseNumber(row[noteCol]) : Object.values(dailyCounts).reduce((a, b) => a + b, 0)

      const item: ShiftLegendItem = {
        code,
        description: desc,
        timeRange,
        isOT,
        period: classifyPeriod(code),
        dailyCounts,
        total: totalVal,
      }
      legend.push(item)
      legendMap.set(code, item)
      legendMap.set(code.toUpperCase(), item)
    }
  }

  // 5. Parse staff rows
  const staffEndRow = totalsRowIdx !== -1 ? totalsRowIdx : normalizedRows.length
  const staff: StaffMember[] = []

  for (let r = headerRowIdx + 1; r < staffEndRow; r++) {
    const row = normalizedRows[r]
    const name = (row[nameCol] || '').trim()
    if (!name) continue
    if (name.includes('=')) break

    const orderNum = parseNumber(row[orderCol]) || staff.length + 1
    const role = (row[roleCol] || '').trim()
    const note = noteCol >= 0 ? (row[noteCol] || '').trim() : ''

    const days: Record<number, DayEntry> = {}
    let computedNormal = 0
    let computedOT = 0
    let leaveDays = 0

    for (const { col, day } of dayColMap) {
      const parsed = parseCellTokens(row[col] || '', legendMap)
      parsed.day = day
      days[day] = parsed
      if (parsed.hasLeave) leaveDays += 1
      for (const token of parsed.tokens) {
        if (token.isLeave) continue
        if (token.isOT) computedOT += 1
        else computedNormal += 1
      }
    }

    const counts: Record<string, number> = {}
    for (const { col, code } of shiftSummaryCols) {
      counts[code] = parseNumber(row[col])
    }

    const totalShifts =
      totalCol >= 0 ? parseNumber(row[totalCol]) : computedNormal + computedOT
    const amount = amountCol >= 0 ? parseNumber(row[amountCol]) : 0
    const amountFormatted = amount.toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

    staff.push({
      id: `staff-${orderNum}-${name}`,
      order: orderNum,
      name,
      shortName: extractShortName(name),
      role,
      avatarColor: AVATAR_COLORS[(orderNum - 1) % AVATAR_COLORS.length],
      initials: extractInitials(name),
      days,
      note,
      counts,
      totalShifts,
      otShifts: computedOT,
      normalShifts: computedNormal,
      leaveDays,
      amount,
      amountFormatted,
    })
  }

  if (staff.length === 0) {
    throw new Error('ไม่พบรายชื่อเจ้าหน้าที่ในไฟล์ตารางเวร')
  }

  // 6. Totals & Grand Totals
  const totals: Record<string, number> = {}
  let grandTotalShifts = 0
  let grandTotalAmount = 0

  if (totalsRowIdx !== -1) {
    const tRow = normalizedRows[totalsRowIdx]
    for (const { col, code } of shiftSummaryCols) {
      totals[code] = parseNumber(tRow[col])
    }
    grandTotalShifts =
      totalCol >= 0
        ? parseNumber(tRow[totalCol])
        : staff.reduce((sum, s) => sum + s.totalShifts, 0)
    grandTotalAmount =
      amountCol >= 0
        ? parseNumber(tRow[amountCol])
        : staff.reduce((sum, s) => sum + s.amount, 0)
  } else {
    for (const { code } of shiftSummaryCols) {
      totals[code] = staff.reduce((sum, s) => sum + (s.counts[code] || 0), 0)
    }
    grandTotalShifts = staff.reduce((sum, s) => sum + s.totalShifts, 0)
    grandTotalAmount = staff.reduce((sum, s) => sum + s.amount, 0)
  }

  const grandTotalOT = staff.reduce((sum, s) => sum + s.otShifts, 0)
  const signatories = parseSignatories(
    normalizedRows,
    totalsRowIdx !== -1 ? totalsRowIdx + 1 : headerRowIdx + staff.length + 1
  )

  const departmentId = inferDepartmentId(
    `${department} ${fileName}`,
    fallbackDepartmentId ?? 'radiology'
  )
  const id = `${yearAD}-${String(month).padStart(2, '0')}-${departmentId}`

  return rebuildRosterMetrics({
    id,
    fileName,
    uploadedAt: new Date().toISOString(),
    hospital,
    title,
    department,
    departmentId,
    dateRangeText:
      dateRangeText || `วันที่ 1 ${monthName} พ.ศ. ${yearBE} ถึง ${daysInMonth} ${monthName} พ.ศ. ${yearBE}`,
    month,
    monthName,
    monthShort,
    yearBE,
    yearAD,
    daysInMonth,
    firstDayOfWeek,
    dayHeaders,
    shiftColumns: shiftSummaryCols.map((s) => s.code),
    staff,
    totals,
    grandTotalShifts,
    grandTotalOT,
    grandTotalAmount,
    legend,
    signatories,
    swaps: [],
  })
}

function formatDayRaw(tokens: ShiftToken[]): string {
  const nonLeave = tokens.filter((t) => !t.isLeave).map((t) => t.code)
  const hasLeave = tokens.some((t) => t.isLeave)
  if (nonLeave.length === 0) return hasLeave ? '[ล]' : ''
  return `${nonLeave.join('/')}${hasLeave ? ' [ล]' : ''}`
}

function rebuildRosterMetrics(roster: MonthlyRoster): MonthlyRoster {
  const knownCodes = new Set<string>(roster.shiftColumns)

  for (const member of roster.staff) {
    const counts: Record<string, number> = {}
    let normalShifts = 0
    let otShifts = 0
    let leaveDays = 0

    for (const dh of roster.dayHeaders) {
      const entry = member.days[dh.day]
      if (!entry) continue
      const tokens = entry.tokens || []
      const hasLeave = tokens.some((t) => t.isLeave)
      const hasOT = tokens.some((t) => isTokenSwappable(t))
      entry.hasLeave = hasLeave
      entry.hasOT = hasOT
      entry.isOff = tokens.length === 0
      entry.raw = formatDayRaw(tokens)

      if (hasLeave) leaveDays += 1
      for (const tok of tokens) {
        if (tok.isLeave) continue
        knownCodes.add(tok.code)
        counts[tok.code] = (counts[tok.code] || 0) + 1
        if (tok.isOT) otShifts += 1
        else normalShifts += 1
      }
    }

    // Ensure every shift column key exists
    for (const code of knownCodes) {
      if (counts[code] === undefined) counts[code] = 0
    }

    member.counts = counts
    member.normalShifts = normalShifts
    member.otShifts = otShifts
    member.leaveDays = leaveDays
    member.totalShifts = normalShifts + otShifts
  }

  roster.shiftColumns = Array.from(knownCodes)

  const totals: Record<string, number> = {}
  for (const code of roster.shiftColumns) {
    totals[code] = roster.staff.reduce((sum, s) => sum + (s.counts[code] || 0), 0)
  }
  roster.totals = totals
  roster.grandTotalShifts = roster.staff.reduce((sum, s) => sum + s.totalShifts, 0)
  roster.grandTotalOT = roster.staff.reduce((sum, s) => sum + s.otShifts, 0)

  // Rebuild legend dailyCounts & totals
  for (const item of roster.legend) {
    const dailyCounts: Record<number, number> = {}
    let total = 0
    for (const dh of roster.dayHeaders) {
      let c = 0
      for (const member of roster.staff) {
        const entry = member.days[dh.day]
        if (!entry) continue
        c += entry.tokens.filter((t) => !t.isLeave && t.code === item.code).length
      }
      dailyCounts[dh.day] = c
      total += c
    }
    item.dailyCounts = dailyCounts
    item.total = total
  }

  return roster
}

export function applyShiftSwap(
  roster: MonthlyRoster,
  input: Omit<ShiftSwapRecord, 'id' | 'createdAt'>
): MonthlyRoster {
  const cloned = structuredClone(roster)
  cloned.swaps = Array.isArray(cloned.swaps) ? cloned.swaps : []

  const fromStaff = cloned.staff.find((s) => s.id === input.fromStaffId)
  const toStaff = cloned.staff.find((s) => s.id === input.toStaffId)

  if (!fromStaff || !toStaff) {
    throw new Error('ไม่พบรายชื่อเจ้าหน้าที่ที่เลือก')
  }
  if (fromStaff.id === toStaff.id) {
    throw new Error('กรุณาเลือกเพื่อนร่วมแผนกคนอื่นเพื่อแลกเวร')
  }

  const fromDayEntry = fromStaff.days[input.fromDay]
  if (!fromDayEntry) {
    throw new Error(`ไม่พบข้อมูลวันที่ ${input.fromDay}`)
  }

  const fromTokIdx = fromDayEntry.tokens.findIndex((t) => t.code === input.fromTokenCode)
  if (fromTokIdx === -1) {
    throw new Error(`ไม่พบเวร ${input.fromTokenCode} ของ ${fromStaff.shortName} ในวันที่ ${input.fromDay}`)
  }

  const fromToken = fromDayEntry.tokens[fromTokIdx]
  if (!isTokenSwappable(fromToken)) {
    throw new Error('ไม่สามารถแลกเวรปกติหรือวันลาได้ แลกได้เฉพาะเวร OT เท่านั้น')
  }

  const toReceiverEntry = toStaff.days[input.fromDay]
  if (toReceiverEntry?.tokens.some((t) => !t.isLeave && t.code === input.fromTokenCode)) {
    throw new Error(
      `${toStaff.shortName} มีเวร ${input.fromTokenCode} ในวันที่ ${input.fromDay} อยู่แล้ว`
    )
  }

  if (input.mode === 'swap') {
    if (!input.toDay || !input.toTokenCode) {
      throw new Error('กรุณาเลือกเวร OT ของเพื่อนร่วมแผนกที่ต้องการแลก')
    }
    const toDayEntry = toStaff.days[input.toDay]
    if (!toDayEntry) {
      throw new Error(`ไม่พบข้อมูลวันที่ ${input.toDay}`)
    }
    const toTokIdx = toDayEntry.tokens.findIndex((t) => t.code === input.toTokenCode)
    if (toTokIdx === -1) {
      throw new Error(`ไม่พบเวร ${input.toTokenCode} ของ ${toStaff.shortName} ในวันที่ ${input.toDay}`)
    }
    const toToken = toDayEntry.tokens[toTokIdx]
    if (!isTokenSwappable(toToken)) {
      throw new Error('ไม่สามารถแลกเวรปกติหรือวันลาได้ แลกได้เฉพาะเวร OT เท่านั้น')
    }
    const fromReceiverEntry = fromStaff.days[input.toDay]
    if (fromReceiverEntry?.tokens.some((t) => !t.isLeave && t.code === input.toTokenCode)) {
      throw new Error(
        `${fromStaff.shortName} มีเวร ${input.toTokenCode} ในวันที่ ${input.toDay} อยู่แล้ว`
      )
    }

    // Remove both tokens first (important if same day!)
    const [removedFrom] = fromDayEntry.tokens.splice(fromTokIdx, 1)
    const [removedTo] = toDayEntry.tokens.splice(toTokIdx, 1)

    if (!toStaff.days[input.fromDay]) {
      toStaff.days[input.fromDay] = {
        day: input.fromDay,
        raw: '',
        tokens: [],
        hasLeave: false,
        hasOT: false,
        isOff: true,
      }
    }
    if (!fromStaff.days[input.toDay]) {
      fromStaff.days[input.toDay] = {
        day: input.toDay,
        raw: '',
        tokens: [],
        hasLeave: false,
        hasOT: false,
        isOff: true,
      }
    }

    toStaff.days[input.fromDay].tokens.push({
      ...removedFrom,
      isSwapped: true,
      swappedFrom: fromStaff.shortName,
    })
    fromStaff.days[input.toDay].tokens.push({
      ...removedTo,
      isSwapped: true,
      swappedFrom: toStaff.shortName,
    })
  } else {
    // 1-way cover / transfer
    const [removedFrom] = fromDayEntry.tokens.splice(fromTokIdx, 1)
    if (!toStaff.days[input.fromDay]) {
      toStaff.days[input.fromDay] = {
        day: input.fromDay,
        raw: '',
        tokens: [],
        hasLeave: false,
        hasOT: false,
        isOff: true,
      }
    }
    toStaff.days[input.fromDay].tokens.push({
      ...removedFrom,
      isSwapped: true,
      swappedFrom: fromStaff.shortName,
    })
  }

  const record: ShiftSwapRecord = {
    ...input,
    id: `swap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  }
  cloned.swaps.unshift(record)

  return rebuildRosterMetrics(cloned)
}

export function revertShiftSwap(roster: MonthlyRoster, swapId: string): MonthlyRoster {
  const cloned = structuredClone(roster)
  cloned.swaps = Array.isArray(cloned.swaps) ? cloned.swaps : []

  const swapIdx = cloned.swaps.findIndex((s) => s.id === swapId)
  if (swapIdx === -1) {
    throw new Error('ไม่พบประวัติการแลกเวรที่ต้องการยกเลิก')
  }

  const record = cloned.swaps[swapIdx]
  const fromStaff = cloned.staff.find((s) => s.id === record.fromStaffId)
  const toStaff = cloned.staff.find((s) => s.id === record.toStaffId)

  if (!fromStaff || !toStaff) {
    throw new Error('ไม่พบรายชื่อเจ้าหน้าที่ในรายการแลกเวรนี้')
  }

  const toReceiverEntry = toStaff.days[record.fromDay]
  const movedFromIdx = toReceiverEntry?.tokens.findIndex(
    (t) => !t.isLeave && t.code === record.fromTokenCode
  )
  if (movedFromIdx === undefined || movedFromIdx === -1) {
    throw new Error('ไม่สามารถยกเลิกได้ เนื่องจากเวรนี้มีการเปลี่ยนแปลงไปแล้ว')
  }

  const [restoredFrom] = toReceiverEntry.tokens.splice(movedFromIdx, 1)
  delete restoredFrom.isSwapped
  delete restoredFrom.swappedFrom
  fromStaff.days[record.fromDay].tokens.push(restoredFrom)

  if (record.mode === 'swap' && record.toDay && record.toTokenCode) {
    const fromReceiverEntry = fromStaff.days[record.toDay]
    const movedToIdx = fromReceiverEntry?.tokens.findIndex(
      (t) => !t.isLeave && t.code === record.toTokenCode
    )
    if (movedToIdx === undefined || movedToIdx === -1) {
      throw new Error('ไม่สามารถยกเลิกได้ เนื่องจากเวรอีกฝั่งมีการเปลี่ยนแปลงไปแล้ว')
    }
    const [restoredTo] = fromReceiverEntry.tokens.splice(movedToIdx, 1)
    delete restoredTo.isSwapped
    delete restoredTo.swappedFrom
    toStaff.days[record.toDay].tokens.push(restoredTo)
  }

  cloned.swaps.splice(swapIdx, 1)
  return rebuildRosterMetrics(cloned)
}

export function normalizeRosterLeaves(roster: MonthlyRoster): MonthlyRoster {
  const cloned = structuredClone(roster)
  cloned.swaps = Array.isArray(cloned.swaps) ? cloned.swaps : []
  for (const member of cloned.staff) {
    for (const dh of cloned.dayHeaders) {
      const entry = member.days[dh.day]
      if (entry) {
        normalizeLeaveEntry(entry)
      }
    }
  }
  return rebuildRosterMetrics(cloned)
}

export function toggleStaffLeave(
  roster: MonthlyRoster,
  staffId: string,
  day: number,
  options?: { force?: 'add' | 'remove'; reason?: string }
): { roster: MonthlyRoster; action: 'added' | 'removed' } {
  const cloned = structuredClone(roster)
  cloned.swaps = Array.isArray(cloned.swaps) ? cloned.swaps : []

  const member = cloned.staff.find((s) => s.id === staffId)
  if (!member) {
    throw new Error('ไม่พบรายชื่อเจ้าหน้าที่ที่เลือก')
  }

  if (!member.days[day]) {
    member.days[day] = {
      day,
      raw: '',
      tokens: [],
      hasLeave: false,
      hasOT: false,
      isOff: true,
    }
  }

  const entry = member.days[day]
  const currentlyHasLeave = entry.tokens.some((t) => t.isLeave)
  const shouldAdd =
    options?.force === 'add'
      ? true
      : options?.force === 'remove'
        ? false
        : !currentlyHasLeave

  if (shouldAdd) {
    const reason = (options?.reason || 'ลาพักผ่อน').trim()
    // Remove existing leave tokens to update reason cleanly without duplicates
    entry.tokens = entry.tokens.filter((t) => !t.isLeave)
    entry.tokens.unshift({
      code: 'ล',
      baseCode: 'ล',
      isLeave: true,
      isOT: false,
      period: 'leave',
      description: reason,
      leaveReason: reason,
    })
    normalizeLeaveEntry(entry)
    return { roster: rebuildRosterMetrics(cloned), action: 'added' }
  } else {
    // Remove leave and restore any suppressed morning normal shift
    entry.tokens = entry.tokens.filter((t) => !t.isLeave)
    if (entry.suppressedTokens && entry.suppressedTokens.length > 0) {
      const toRestore: ShiftToken[] = []
      for (const sup of entry.suppressedTokens) {
        if (!entry.tokens.some((t) => t.code === sup.code && t.isOT === sup.isOT)) {
          toRestore.push(sup)
        }
      }
      entry.tokens = [...toRestore, ...entry.tokens]
      delete entry.suppressedTokens
    }
    return { roster: rebuildRosterMetrics(cloned), action: 'removed' }
  }
}

export function parseCsvText(
  csvText: string,
  fileName = 'roster.csv',
  fallbackDepartmentId?: DepartmentId
): MonthlyRoster {
  const cleanText = csvText.replace(/^\uFEFF/, '')
  const result = Papa.parse<string[]>(cleanText, {
    skipEmptyLines: false,
  })
  return parseRosterRows(result.data, fileName, fallbackDepartmentId)
}

export async function parseRosterFile(
  file: File,
  fallbackDepartmentId?: DepartmentId
): Promise<MonthlyRoster> {
  const lower = file.name.toLowerCase()
  const buffer = await file.arrayBuffer()

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const XLSX = await import('xlsx')
    const workbook = XLSX.read(buffer, { type: 'array' })
    const firstSheetName = workbook.SheetNames[0]
    if (!firstSheetName) {
      throw new Error('ไฟล์ Excel ไม่มีแผ่นงาน (Sheet)')
    }
    const sheet = workbook.Sheets[firstSheetName]
    const rows = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
      defval: '',
      raw: false,
    })
    return parseRosterRows(rows, file.name, fallbackDepartmentId)
  }

  // CSV: Try UTF-8 first, fallback to Windows-874 (Thai Excel ANSI) if garbled
  const utf8Text = new TextDecoder('utf-8', { fatal: false }).decode(buffer)
  const hasReplacementChar = utf8Text.includes('\uFFFD')
  const hasThai = /[\u0E00-\u0E7F]/.test(utf8Text)

  if (hasReplacementChar || !hasThai) {
    try {
      const tis620Text = new TextDecoder('windows-874').decode(buffer)
      if (/[\u0E00-\u0E7F]/.test(tis620Text)) {
        return parseCsvText(tis620Text, file.name, fallbackDepartmentId)
      }
    } catch {
      // Fallback to utf8
    }
  }

  return parseCsvText(utf8Text, file.name, fallbackDepartmentId)
}

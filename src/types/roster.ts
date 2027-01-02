export type ShiftPeriod = 'morning' | 'afternoon' | 'night' | 'leave' | 'other'

export interface ShiftToken {
  code: string
  baseCode: string
  isLeave: boolean
  isOT: boolean
  period: ShiftPeriod
  timeRange?: string
  description?: string
  isSwapped?: boolean
  swappedFrom?: string
  leaveReason?: string
}

export interface ShiftSwapRecord {
  id: string
  createdAt: string
  mode: 'swap' | 'transfer'
  fromStaffId: string
  fromStaffName: string
  fromStaffShortName: string
  fromDay: number
  fromTokenCode: string
  toStaffId: string
  toStaffName: string
  toStaffShortName: string
  toDay?: number
  toTokenCode?: string
  note?: string
}

export interface DeviceOwner {
  name: string
  shortName: string
}

export interface DayEntry {
  day: number
  raw: string
  tokens: ShiftToken[]
  suppressedTokens?: ShiftToken[]
  hasLeave: boolean
  hasOT: boolean
  isOff: boolean
}

export interface StaffMember {
  id: string
  order: number
  name: string
  shortName: string
  role: string
  avatarColor: string
  initials: string
  days: Record<number, DayEntry>
  note: string
  counts: Record<string, number>
  totalShifts: number
  otShifts: number
  normalShifts: number
  leaveDays: number
  amount: number
  amountFormatted: string
}

export interface ShiftLegendItem {
  code: string
  description: string
  timeRange: string
  isOT: boolean
  period: ShiftPeriod
  dailyCounts: Record<number, number>
  total: number
}

export interface Signatory {
  role: string
  name: string
  position: string
}

export interface RosterDayHeader {
  day: number
  weekdayShort: string
  weekdayIndex: number // 0 = Sun ... 6 = Sat
  isWeekend: boolean
}

export type DepartmentId = 'radiology' | 'medtech'

export interface DepartmentInfo {
  id: DepartmentId
  name: string
  shortName: string
  subtitle: string
}

export const DEPARTMENTS: DepartmentInfo[] = [
  {
    id: 'radiology',
    name: 'XRAY',
    shortName: 'XRAY',
    subtitle: 'งานรังสีวิทยา',
  },
  {
    id: 'medtech',
    name: 'LAB',
    shortName: 'LAB',
    subtitle: 'งานเทคนิคการแพทย์',
  },
]

export interface MonthlyRoster {
  id: string
  fileName: string
  uploadedAt: string
  hospital: string
  title: string
  department: string
  departmentId: DepartmentId
  dateRangeText: string
  month: number // 1..12
  monthName: string
  monthShort: string
  yearBE: number
  yearAD: number
  daysInMonth: number
  firstDayOfWeek: number // 0 = Sun ... 6 = Sat
  dayHeaders: RosterDayHeader[]
  shiftColumns: string[]
  staff: StaffMember[]
  totals: Record<string, number>
  grandTotalShifts: number
  grandTotalOT: number
  grandTotalAmount: number
  legend: ShiftLegendItem[]
  signatories: Signatory[]
  swaps: ShiftSwapRecord[]
}

export type ActiveTab = 'calendar' | 'timeline' | 'matrix' | 'recap'
export type ThemeMode = 'light' | 'dark'
export type FontScaleMode = 'auto' | 'lg' | 'xl'

export type EventCategory = 'meeting' | 'training' | 'activity' | 'important'
export type EventScope = DepartmentId | 'all'

export interface CalendarEvent {
  id: string
  dateKey: string // YYYY-MM-DD (AD)
  yearAD: number
  month: number
  day: number
  title: string
  timeRange?: string
  location?: string
  category: EventCategory
  scope: EventScope
  note?: string
  createdBy?: string
  createdAt: string
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error'

import { SAMPLE_LAB_ROSTER_CSV, SAMPLE_ROSTER_CSV } from '../data/sampleRosterCsv'
import type {
  CalendarEvent,
  DepartmentId,
  DeviceOwner,
  FontScaleMode,
  MonthlyRoster,
  ThemeMode,
} from '../types/roster'
import {
  inferDepartmentId,
  normalizeRosterLeaves,
  parseCsvText,
} from './rosterParser'

const ROSTERS_KEY = 'maikaen_rosters_v1'
const EVENTS_KEY = 'maikaen_events_v1'
const THEME_KEY = 'maikaen_theme_v1'
const LEGACY_DEVICE_OWNER_KEY = 'maikaen_device_owner_v1'
const DEVICE_OWNER_MAP_KEY = 'maikaen_device_owner_map_v1'
const ONBOARDED_KEY = 'maikaen_onboarded_v1'
const FONT_SCALE_KEY = 'maikaen_font_scale_v1'
const DEPARTMENT_KEY = 'maikaen_department_v1'

export function sortRosters(rosters: MonthlyRoster[]): MonthlyRoster[] {
  return [...rosters].sort((a, b) => {
    if (a.yearAD !== b.yearAD) return a.yearAD - b.yearAD
    if (a.month !== b.month) return a.month - b.month
    return a.department.localeCompare(b.department, 'th')
  })
}

export function loadInitialRosters(): MonthlyRoster[] {
  const sampleXray = parseCsvText(
    SAMPLE_ROSTER_CSV,
    'ตารางเวร-XRAY-ธค-2569.csv',
    'radiology'
  )
  const sampleLab = parseCsvText(
    SAMPLE_LAB_ROSTER_CSV,
    'ตารางเวร-LAB-ธค-2569.csv',
    'medtech'
  )

  try {
    const raw = localStorage.getItem(ROSTERS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as MonthlyRoster[]
      if (Array.isArray(parsed) && parsed.length > 0) {
        const normalized = parsed.map((r) =>
          normalizeRosterLeaves({
            ...r,
            departmentId: r.departmentId ?? inferDepartmentId(r.department || ''),
            swaps: Array.isArray(r.swaps) ? r.swaps : [],
          })
        )
        if (!normalized.some((r) => r.departmentId === 'medtech')) {
          normalized.push(sampleLab)
        }
        return sortRosters(normalized)
      }
    }
  } catch {
    // ignore storage errors
  }
  return sortRosters([sampleXray, sampleLab])
}

export function saveRosters(rosters: MonthlyRoster[]): void {
  try {
    localStorage.setItem(ROSTERS_KEY, JSON.stringify(sortRosters(rosters)))
  } catch {
    // ignore quota errors
  }
}

export function loadDepartment(): DepartmentId {
  try {
    const saved = localStorage.getItem(DEPARTMENT_KEY)
    if (saved === 'radiology' || saved === 'medtech') return saved
  } catch {
    // ignore
  }
  return 'radiology'
}

export function saveDepartment(dept: DepartmentId): void {
  try {
    localStorage.setItem(DEPARTMENT_KEY, dept)
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore
  }
  return 'light'
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // ignore
  }
}

function readOwnerMap(): Partial<Record<DepartmentId, DeviceOwner>> {
  try {
    const raw = localStorage.getItem(DEVICE_OWNER_MAP_KEY)
    if (raw) {
      return JSON.parse(raw) as Partial<Record<DepartmentId, DeviceOwner>>
    }
    // Migrate legacy single-owner key into 'radiology'
    const legacyRaw = localStorage.getItem(LEGACY_DEVICE_OWNER_KEY)
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as DeviceOwner
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
        const migrated: Partial<Record<DepartmentId, DeviceOwner>> = {
          radiology: {
            name: parsed.name.trim(),
            shortName: (parsed.shortName || parsed.name).trim(),
          },
        }
        localStorage.setItem(DEVICE_OWNER_MAP_KEY, JSON.stringify(migrated))
        return migrated
      }
    }
  } catch {
    // ignore
  }
  return {}
}

export function loadDeviceOwner(dept: DepartmentId): DeviceOwner | null {
  const map = readOwnerMap()
  const entry = map[dept]
  if (entry && typeof entry.name === 'string' && entry.name.trim()) {
    return {
      name: entry.name.trim(),
      shortName: (entry.shortName || entry.name).trim(),
    }
  }
  return null
}

export function saveDeviceOwner(dept: DepartmentId, owner: DeviceOwner | null): void {
  try {
    const map = readOwnerMap()
    if (owner) {
      map[dept] = owner
    } else {
      delete map[dept]
    }
    localStorage.setItem(DEVICE_OWNER_MAP_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
}

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return false
  }
}

export function markOnboardingCompleted(): void {
  try {
    localStorage.setItem(ONBOARDED_KEY, '1')
  } catch {
    // ignore
  }
}

export function loadFontScale(): FontScaleMode {
  try {
    const saved = localStorage.getItem(FONT_SCALE_KEY)
    if (saved === 'auto' || saved === 'lg' || saved === 'xl') return saved
  } catch {
    // ignore
  }
  return 'auto'
}

export function saveFontScale(scale: FontScaleMode): void {
  try {
    localStorage.setItem(FONT_SCALE_KEY, scale)
  } catch {
    // ignore
  }
}

function sortStoredEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) => {
    if (a.yearAD !== b.yearAD) return a.yearAD - b.yearAD
    if (a.month !== b.month) return a.month - b.month
    if (a.day !== b.day) return a.day - b.day
    const ta = a.timeRange || ''
    const tb = b.timeRange || ''
    if (ta !== tb) return ta.localeCompare(tb, 'th')
    return a.createdAt.localeCompare(b.createdAt)
  })
}

export function loadEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as CalendarEvent[]
      if (Array.isArray(parsed)) {
        return sortStoredEvents(parsed)
      }
    }
  } catch {
    // ignore
  }
  return []
}

export function saveEvents(events: CalendarEvent[]): void {
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(sortStoredEvents(events)))
  } catch {
    // ignore
  }
}

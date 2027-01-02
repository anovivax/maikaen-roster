import type { CalendarEvent, MonthlyRoster } from '../types/roster'
import { inferDepartmentId, normalizeRosterLeaves } from './rosterParser'
import { sortRosters } from './storage'

interface CloudRosterWrapper {
  id: string
  departmentId: string
  updatedAt: string
  payload: string
}

const ROOT_PATH = 'maikaen_v1'

function endpoint(baseUrl: string, path: string): string {
  return `${baseUrl}/${ROOT_PATH}/${path}.json`
}

function wrapRoster(roster: MonthlyRoster): CloudRosterWrapper {
  return {
    id: roster.id,
    departmentId: roster.departmentId,
    updatedAt: new Date().toISOString(),
    payload: JSON.stringify(roster),
  }
}

export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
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

export async function testFirebaseConnection(baseUrl: string): Promise<boolean> {
  const res = await fetch(endpoint(baseUrl, 'ping'), {
    method: 'GET',
    cache: 'no-store',
  })
  return res.ok
}

export async function fetchCloudState(baseUrl: string): Promise<{
  rosters: MonthlyRoster[]
  events: CalendarEvent[]
  isEmpty: boolean
}> {
  const res = await fetch(`${baseUrl}/${ROOT_PATH}.json`, {
    method: 'GET',
    cache: 'no-store',
  })
  if (!res.ok) {
    throw new Error(`ไม่สามารถเชื่อมต่อฐานข้อมูลได้ (HTTP ${res.status})`)
  }
  const data = (await res.json()) as {
    rosters?: Record<string, CloudRosterWrapper | MonthlyRoster>
    events?: Record<string, CalendarEvent>
  } | null

  if (!data) {
    return { rosters: [], events: [], isEmpty: true }
  }

  const rosters: MonthlyRoster[] = []
  if (data.rosters && typeof data.rosters === 'object') {
    for (const val of Object.values(data.rosters)) {
      if (!val) continue
      try {
        const parsed =
          typeof (val as CloudRosterWrapper).payload === 'string'
            ? (JSON.parse((val as CloudRosterWrapper).payload) as MonthlyRoster)
            : (val as MonthlyRoster)
        if (parsed && parsed.id && Array.isArray(parsed.staff)) {
          rosters.push(
            normalizeRosterLeaves({
              ...parsed,
              departmentId:
                parsed.departmentId ?? inferDepartmentId(parsed.department || ''),
              swaps: Array.isArray(parsed.swaps) ? parsed.swaps : [],
            })
          )
        }
      } catch {
        // skip malformed entry
      }
    }
  }

  const events: CalendarEvent[] = []
  if (data.events && typeof data.events === 'object') {
    for (const val of Object.values(data.events)) {
      if (val && val.id && val.title && val.day) {
        events.push(val)
      }
    }
  }

  const isEmpty = rosters.length === 0 && events.length === 0
  return {
    rosters: sortRosters(rosters),
    events: sortEvents(events),
    isEmpty,
  }
}

export async function pushRosterToCloud(
  baseUrl: string,
  roster: MonthlyRoster
): Promise<void> {
  const res = await fetch(
    endpoint(baseUrl, `rosters/${encodeURIComponent(roster.id)}`),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(wrapRoster(roster)),
    }
  )
  if (!res.ok) {
    throw new Error(`บันทึกตารางเวรขึ้นคลาวด์ไม่สำเร็จ (HTTP ${res.status})`)
  }
}

export async function pushAllRostersToCloud(
  baseUrl: string,
  rosters: MonthlyRoster[]
): Promise<void> {
  await Promise.all(rosters.map((r) => pushRosterToCloud(baseUrl, r)))
}

export async function deleteRosterFromCloud(
  baseUrl: string,
  rosterId: string
): Promise<void> {
  const res = await fetch(
    endpoint(baseUrl, `rosters/${encodeURIComponent(rosterId)}`),
    {
      method: 'DELETE',
    }
  )
  if (!res.ok) {
    throw new Error(`ลบตารางเวรบนคลาวด์ไม่สำเร็จ (HTTP ${res.status})`)
  }
}

export async function pushEventToCloud(
  baseUrl: string,
  event: CalendarEvent
): Promise<void> {
  const res = await fetch(
    endpoint(baseUrl, `events/${encodeURIComponent(event.id)}`),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    }
  )
  if (!res.ok) {
    throw new Error(`บันทึกประชุม/อีเวนต์ขึ้นคลาวด์ไม่สำเร็จ (HTTP ${res.status})`)
  }
}

export async function pushAllEventsToCloud(
  baseUrl: string,
  events: CalendarEvent[]
): Promise<void> {
  await Promise.all(events.map((e) => pushEventToCloud(baseUrl, e)))
}

export async function deleteEventFromCloud(
  baseUrl: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    endpoint(baseUrl, `events/${encodeURIComponent(eventId)}`),
    {
      method: 'DELETE',
    }
  )
  if (!res.ok) {
    throw new Error(`ลบประชุม/อีเวนต์บนคลาวด์ไม่สำเร็จ (HTTP ${res.status})`)
  }
}

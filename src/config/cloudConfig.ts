// Baked-in Firebase Realtime Database URL for Maikaen Hospital (XRAY & LAB)
const BAKED_FIREBASE_DB_URL =
  'https://maikaen-roster-default-rtdb.asia-southeast1.firebasedatabase.app'

// Set VITE_FIREBASE_DB_URL in .env / GitHub Actions secrets to override the default URL
export const DEFAULT_FIREBASE_DB_URL =
  ((import.meta.env.VITE_FIREBASE_DB_URL as string | undefined) ?? '').trim() ||
  BAKED_FIREBASE_DB_URL

export const FIREBASE_URL_STORAGE_KEY = 'maikaen_firebase_url_v1'

export function normalizeFirebaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\.json(\?.*)?$/i, '').replace(/\/+$/, '')
  if (!trimmed) return ''
  if (!/^https:\/\/[a-zA-Z0-9.-]+/i.test(trimmed)) {
    throw new Error('กรุณาใส่ลิงก์ Firebase Realtime Database ที่ขึ้นต้นด้วย https://')
  }
  return trimmed
}

export function getActiveFirebaseUrl(): string {
  try {
    const saved = localStorage.getItem(FIREBASE_URL_STORAGE_KEY)
    if (saved && saved.trim()) {
      return normalizeFirebaseUrl(saved)
    }
  } catch {
    // ignore storage errors
  }
  if (!DEFAULT_FIREBASE_DB_URL) return ''
  try {
    return normalizeFirebaseUrl(DEFAULT_FIREBASE_DB_URL)
  } catch {
    return ''
  }
}

export function saveFirebaseUrl(url: string): void {
  try {
    const normalized = url.trim() ? normalizeFirebaseUrl(url) : ''
    if (normalized) {
      localStorage.setItem(FIREBASE_URL_STORAGE_KEY, normalized)
    } else {
      localStorage.removeItem(FIREBASE_URL_STORAGE_KEY)
    }
  } catch {
    // ignore
  }
}

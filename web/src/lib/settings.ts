import type { AppSettings, BibleLocation } from './types'

const SETTINGS_KEY = 'bensbible.settings'
const LOCATION_KEY = 'lastReadLocation'

export const defaultSettings: AppSettings = {
  verseOfTheDayEnabled: false,
  verseOfTheDayHour: 8,
  verseOfTheDayMinute: 0,
  memorizeReminderEnabled: false,
  memorizeReminderHour: 20,
  memorizeReminderMinute: 0,
  readingPlanReminderEnabled: false,
  readingPlanReminderHour: 7,
  readingPlanReminderMinute: 0,
  theme: 'system',
  readerFontSize: 18,
  readerFontFamily: 'serif',
  votdCardDismissedOn: null,
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...defaultSettings }
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<AppSettings>) }
  } catch {
    return { ...defaultSettings }
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function loadLastLocation(): BibleLocation {
  try {
    const raw = localStorage.getItem(LOCATION_KEY)
    if (!raw) return { bookName: 'Genesis', chapterNumber: 1 }
    const parsed = JSON.parse(raw) as BibleLocation
    if (!parsed.bookName || !parsed.chapterNumber) {
      return { bookName: 'Genesis', chapterNumber: 1 }
    }
    return parsed
  } catch {
    return { bookName: 'Genesis', chapterNumber: 1 }
  }
}

export function saveLastLocation(location: BibleLocation): void {
  localStorage.setItem(LOCATION_KEY, JSON.stringify(location))
}

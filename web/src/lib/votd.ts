import { verseOfTheDayVerses, type VerseOfTheDayEntry } from '../data/verseOfTheDay'

export function dayOfYear(date: Date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0)
  const diff = date.getTime() - start.getTime()
  return Math.floor(diff / 86_400_000)
}

export function todaysVerse(date: Date = new Date()): VerseOfTheDayEntry {
  const day = dayOfYear(date)
  return verseOfTheDayVerses.find((entry) => entry.dayOfYear === day) ?? verseOfTheDayVerses[0]!
}

export function todayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

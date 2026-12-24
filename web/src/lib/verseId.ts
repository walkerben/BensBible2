import type { VerseId } from './types'

export function verseKey(id: VerseId): string {
  return `${id.book}:${id.chapter}:${id.verse}`
}

export function parseVerseKey(key: string): VerseId | null {
  const parts = key.split(':')
  if (parts.length !== 3) return null
  const chapter = Number(parts[1])
  const verse = Number(parts[2])
  if (!Number.isInteger(chapter) || !Number.isInteger(verse)) return null
  return { book: parts[0] ?? '', chapter, verse }
}

export function displayReference(id: VerseId): string {
  return `${id.book} ${id.chapter}:${id.verse}`
}

export function memorizeVerseKey(bookName: string, chapterNumber: number, verseNumber: number): string {
  return `${bookName} ${chapterNumber}:${verseNumber}`
}

export function displayRange(verseIds: VerseId[]): string {
  if (verseIds.length === 0) return ''
  const sorted = [...verseIds].sort((a, b) => a.verse - b.verse)
  const first = sorted[0]
  if (!first) return ''
  const verses = sorted.map((id) => id.verse)
  const ranges: string[] = []
  let rangeStart = verses[0] ?? 0
  let rangeEnd = rangeStart
  for (let i = 1; i < verses.length; i += 1) {
    const current = verses[i] ?? 0
    if (current === rangeEnd + 1) {
      rangeEnd = current
    } else {
      ranges.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`)
      rangeStart = current
      rangeEnd = current
    }
  }
  ranges.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`)
  return `${first.book} ${first.chapter}:${ranges.join(', ')}`
}

export function verseNumber(verse: { verse: string }): number {
  return Number.parseInt(verse.verse, 10) || 0
}

export function chapterNumber(chapter: { chapter: string }): number {
  return Number.parseInt(chapter.chapter, 10) || 0
}

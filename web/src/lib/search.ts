import type { BibleLocation, Book, SearchMode, SearchResult } from './types'
import { chapterNumber, verseNumber } from './verseId'
import type { BookGroupId } from '../data/bookGroups'
import { filterBooks } from '../data/bookGroups'

export function parseNavigationTarget(query: string, allBooks: string[]): BibleLocation | null {
  const parts = query.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2) return null
  const lastPart = parts[parts.length - 1]
  if (!lastPart) return null
  const cv = lastPart.split(':')
  const chapter = Number.parseInt(cv[0] ?? '', 10)
  if (!Number.isInteger(chapter) || chapter <= 0) return null
  const verse = cv.length > 1 ? Number.parseInt(cv[1] ?? '', 10) : undefined
  const potentialBook = parts.slice(0, -1).join(' ')
  const aliases: Record<string, string> = { Psalm: 'Psalms' }
  const resolvedBook = aliases[potentialBook] ?? potentialBook
  const book = allBooks.find((name) => name.localeCompare(resolvedBook, undefined, { sensitivity: 'accent' }) === 0)
  if (!book) return null
  return {
    bookName: book,
    chapterNumber: chapter,
    verseNumber: verse !== undefined && Number.isInteger(verse) ? verse : undefined,
  }
}

function matchesQuery(text: string, query: string, mode: SearchMode): boolean {
  const haystack = text.toLocaleLowerCase()
  if (mode === 'phrase') {
    return haystack.includes(query.toLocaleLowerCase())
  }
  const words = query.split(/\s+/).filter(Boolean)
  return words.every((word) => haystack.includes(word.toLocaleLowerCase()))
}

export function searchBooks(
  books: Book[],
  query: string,
  mode: SearchMode,
  groupId: BookGroupId,
  allBookNames: string[],
): SearchResult[] {
  const allowed = new Set(filterBooks(groupId, allBookNames))
  const results: SearchResult[] = []
  for (const book of books) {
    if (!allowed.has(book.book)) continue
    for (const chapter of book.chapters) {
      for (const verse of chapter.verses) {
        if (matchesQuery(verse.text, query, mode)) {
          results.push({
            bookName: book.book,
            chapter: chapterNumber(chapter),
            verse: verseNumber(verse),
            text: verse.text,
          })
        }
      }
    }
  }
  return results
}

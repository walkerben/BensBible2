import type { Book, Chapter } from './types'
import { chapterNumber } from './verseId'

const bookCache = new Map<string, Book>()
let bookNamesCache: string[] | null = null

export function bibleAssetUrl(fileName: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  return `${base}bibles/kjv/${fileName}`
}

export function bookFileName(bookName: string): string {
  return `${bookName.replaceAll(' ', '')}.json`
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`)
  }
  return (await response.json()) as T
}

export async function loadBookNames(): Promise<string[]> {
  if (bookNamesCache) return bookNamesCache
  bookNamesCache = await fetchJson<string[]>(bibleAssetUrl('Books.json'))
  return bookNamesCache
}

export async function loadBook(name: string): Promise<Book> {
  const cached = bookCache.get(name)
  if (cached) return cached
  const book = await fetchJson<Book>(bibleAssetUrl(bookFileName(name)))
  bookCache.set(name, book)
  return book
}

export async function loadChapter(bookName: string, chapter: number): Promise<Chapter> {
  const book = await loadBook(bookName)
  const found = book.chapters.find((item) => chapterNumber(item) === chapter)
  if (!found) {
    throw new Error(`Chapter ${chapter} not found in ${bookName}`)
  }
  return found
}

export async function loadAllBooks(): Promise<Book[]> {
  const names = await loadBookNames()
  return Promise.all(names.map((name) => loadBook(name)))
}

export function resetBibleCacheForTests(): void {
  bookCache.clear()
  bookNamesCache = null
}

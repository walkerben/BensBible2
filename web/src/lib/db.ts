import Dexie, { type Table } from 'dexie'
import type {
  MemorizedVerse,
  MemoryReviewLog,
  Presentation,
  PresentationSlide,
  ReadingPlanProgress,
  VerseAnnotation,
  VerseId,
} from './types'
import { memorizeVerseKey, verseKey } from './verseId'

export class BibleDatabase extends Dexie {
  annotations!: Table<VerseAnnotation, string>
  presentations!: Table<Presentation, string>
  slides!: Table<PresentationSlide, string>
  memorizedVerses!: Table<MemorizedVerse, string>
  reviewLogs!: Table<MemoryReviewLog, string>
  readingPlanProgress!: Table<ReadingPlanProgress, string>

  constructor() {
    super('bensbible')
    this.version(1).stores({
      annotations: 'verseKey, bookName, chapterNumber, verseNumber, isBookmarked, [bookName+chapterNumber]',
      presentations: 'id, createdAt',
      slides: 'id, presentationId, order',
      memorizedVerses: 'id, &[bookName+chapterNumber+verseNumber], addedAt, nextReviewDate',
      reviewLogs: 'id, verseKey, reviewedAt',
      readingPlanProgress: 'id, planId',
    })
  }
}

export const db = new BibleDatabase()

function newId(): string {
  return crypto.randomUUID()
}

function isEmptyAnnotation(annotation: VerseAnnotation): boolean {
  return annotation.highlightColorRaw == null && !annotation.noteText && !annotation.isBookmarked
}

async function findOrCreateAnnotation(id: VerseId): Promise<VerseAnnotation> {
  const key = verseKey(id)
  const existing = await db.annotations.get(key)
  if (existing) return existing
  return {
    verseKey: key,
    bookName: id.book,
    chapterNumber: id.chapter,
    verseNumber: id.verse,
    highlightColorRaw: null,
    noteText: null,
    isBookmarked: false,
  }
}

export async function fetchChapterAnnotations(book: string, chapter: number): Promise<Record<string, VerseAnnotation>> {
  const rows = await db.annotations.where({ bookName: book, chapterNumber: chapter }).toArray()
  return Object.fromEntries(rows.map((row) => [row.verseKey, row]))
}

export async function setHighlight(color: VerseAnnotation['highlightColorRaw'], ids: VerseId[]): Promise<void> {
  await db.transaction('rw', db.annotations, async () => {
    for (const id of ids) {
      const annotation = await findOrCreateAnnotation(id)
      annotation.highlightColorRaw = color
      if (isEmptyAnnotation(annotation)) await db.annotations.delete(annotation.verseKey)
      else await db.annotations.put(annotation)
    }
  })
}

export async function toggleBookmark(ids: VerseId[]): Promise<void> {
  await db.transaction('rw', db.annotations, async () => {
    const annotations = await Promise.all(ids.map((id) => findOrCreateAnnotation(id)))
    const allBookmarked = annotations.every((item) => item.isBookmarked)
    for (const annotation of annotations) {
      annotation.isBookmarked = !allBookmarked
      if (isEmptyAnnotation(annotation)) await db.annotations.delete(annotation.verseKey)
      else await db.annotations.put(annotation)
    }
  })
}

export async function saveNote(text: string, id: VerseId): Promise<void> {
  const annotation = await findOrCreateAnnotation(id)
  annotation.noteText = text.trim() ? text : null
  if (isEmptyAnnotation(annotation)) await db.annotations.delete(annotation.verseKey)
  else await db.annotations.put(annotation)
}

export async function fetchAllBookmarks(): Promise<VerseAnnotation[]> {
  const rows = await db.annotations.filter((row) => row.isBookmarked).toArray()
  return rows.sort((a, b) => {
    const book = a.bookName.localeCompare(b.bookName)
    if (book !== 0) return book
    if (a.chapterNumber !== b.chapterNumber) return a.chapterNumber - b.chapterNumber
    return a.verseNumber - b.verseNumber
  })
}

export async function fetchAllNotes(): Promise<VerseAnnotation[]> {
  const rows = await db.annotations.filter((row) => Boolean(row.noteText)).toArray()
  return rows.sort((a, b) => {
    const book = a.bookName.localeCompare(b.bookName)
    if (book !== 0) return book
    if (a.chapterNumber !== b.chapterNumber) return a.chapterNumber - b.chapterNumber
    return a.verseNumber - b.verseNumber
  })
}

export async function removeBookmark(annotation: VerseAnnotation): Promise<void> {
  annotation.isBookmarked = false
  if (isEmptyAnnotation(annotation)) await db.annotations.delete(annotation.verseKey)
  else await db.annotations.put(annotation)
}

export const ROMAN_ROAD: { book: string; chapter: number; verse: number; text: string }[] = [
  { book: 'Romans', chapter: 3, verse: 23, text: 'For all have sinned, and come short of the glory of God;' },
  { book: 'Romans', chapter: 6, verse: 23, text: 'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.' },
  { book: 'Romans', chapter: 5, verse: 8, text: 'But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.' },
  { book: 'Romans', chapter: 10, verse: 9, text: 'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.' },
  { book: 'Romans', chapter: 10, verse: 10, text: 'For with the heart man believeth unto righteousness; and with the mouth confession is made unto salvation.' },
  { book: 'Romans', chapter: 10, verse: 13, text: 'For whosoever shall call upon the name of the Lord shall be saved.' },
]

export const DEFAULT_MEMORIZE_VERSES: { book: string; chapter: number; verse: number; text: string }[] = [
  { book: 'John', chapter: 3, verse: 16, text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
  { book: 'Jeremiah', chapter: 29, verse: 11, text: 'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' },
  { book: 'Philippians', chapter: 4, verse: 13, text: 'I can do all things through Christ which strengtheneth me.' },
  { book: 'Romans', chapter: 8, verse: 28, text: 'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
  { book: 'Proverbs', chapter: 3, verse: 5, text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
  { book: 'Isaiah', chapter: 40, verse: 31, text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.' },
  { book: 'Joshua', chapter: 1, verse: 9, text: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
]

export async function seedIfNeeded(): Promise<void> {
  const presentationCount = await db.presentations.count()
  if (presentationCount === 0) {
    const presentation: Presentation = { id: newId(), name: 'Roman Road', createdAt: Date.now() }
    await db.presentations.add(presentation)
    await db.slides.bulkAdd(
      ROMAN_ROAD.map((entry, index) => ({
        id: newId(),
        presentationId: presentation.id,
        bookName: entry.book,
        chapterNumber: entry.chapter,
        verseNumber: entry.verse,
        verseText: entry.text,
        order: index,
      })),
    )
  }

  const memorizeCount = await db.memorizedVerses.count()
  if (memorizeCount === 0) {
    const now = Date.now()
    await db.memorizedVerses.bulkAdd(
      DEFAULT_MEMORIZE_VERSES.map((entry) => ({
        id: newId(),
        bookName: entry.book,
        chapterNumber: entry.chapter,
        verseNumber: entry.verse,
        verseText: entry.text,
        repetitions: 0,
        easeFactor: 2.5,
        intervalDays: 1,
        nextReviewDate: now,
        addedAt: now,
        lastReviewedAt: null,
        totalReviews: 0,
      })),
    )
  }
}

export async function createPresentation(name: string): Promise<Presentation> {
  const presentation: Presentation = { id: newId(), name, createdAt: Date.now() }
  await db.presentations.add(presentation)
  return presentation
}

export async function addSlides(
  presentationId: string,
  verses: { bookName: string; chapterNumber: number; verseNumber: number; text: string }[],
): Promise<void> {
  const existing = await db.slides.where('presentationId').equals(presentationId).count()
  await db.slides.bulkAdd(
    verses.map((verse, index) => ({
      id: newId(),
      presentationId,
      bookName: verse.bookName,
      chapterNumber: verse.chapterNumber,
      verseNumber: verse.verseNumber,
      verseText: verse.text,
      order: existing + index,
    })),
  )
}

export async function addMemorizedVerse(
  bookName: string,
  chapterNumber: number,
  verseNumber: number,
  verseText: string,
): Promise<void> {
  const existing = await db.memorizedVerses
    .where('[bookName+chapterNumber+verseNumber]')
    .equals([bookName, chapterNumber, verseNumber])
    .first()
  if (existing) return
  const now = Date.now()
  await db.memorizedVerses.add({
    id: newId(),
    bookName,
    chapterNumber,
    verseNumber,
    verseText,
    repetitions: 0,
    easeFactor: 2.5,
    intervalDays: 1,
    nextReviewDate: now,
    addedAt: now,
    lastReviewedAt: null,
    totalReviews: 0,
  })
}

export async function startPlan(planId: string): Promise<void> {
  const existing = await db.readingPlanProgress.where('planId').equals(planId).first()
  if (existing) return
  await db.readingPlanProgress.add({
    id: newId(),
    planId,
    startedAt: Date.now(),
    completedAt: null,
    completedDaysData: '',
  })
}

export { memorizeVerseKey, newId }

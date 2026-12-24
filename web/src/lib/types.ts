export type HighlightColorName = 'yellow' | 'green' | 'blue' | 'pink' | 'orange'

export interface Verse {
  verse: string
  text: string
}

export interface Chapter {
  chapter: string
  verses: Verse[]
}

export interface Book {
  book: string
  chapters: Chapter[]
}

export interface BibleLocation {
  bookName: string
  chapterNumber: number
  verseNumber?: number
}

export interface VerseId {
  book: string
  chapter: number
  verse: number
}

export interface VerseAnnotation {
  verseKey: string
  bookName: string
  chapterNumber: number
  verseNumber: number
  highlightColorRaw: HighlightColorName | null
  noteText: string | null
  isBookmarked: boolean
}

export interface Presentation {
  id: string
  name: string
  createdAt: number
}

export interface PresentationSlide {
  id: string
  presentationId: string
  bookName: string
  chapterNumber: number
  verseNumber: number
  verseText: string
  order: number
}

export interface MemorizedVerse {
  id: string
  bookName: string
  chapterNumber: number
  verseNumber: number
  verseText: string
  repetitions: number
  easeFactor: number
  intervalDays: number
  nextReviewDate: number
  addedAt: number
  lastReviewedAt: number | null
  totalReviews: number
}

export interface MemoryReviewLog {
  id: string
  verseKey: string
  reviewedAt: number
  quality: number
  exerciseType: string
}

export interface ReadingPlanProgress {
  id: string
  planId: string
  startedAt: number
  completedAt: number | null
  completedDaysData: string
}

export interface ReadingEntry {
  bookName: string
  chapter: number
}

export interface ReadingPlanDay {
  dayNumber: number
  readings: ReadingEntry[]
}

export interface ReadingPlan {
  id: string
  title: string
  description: string
  category: string
  totalDays: number
  days: ReadingPlanDay[]
}

export type SearchMode = 'phrase' | 'allWords'

export interface SearchResult {
  bookName: string
  chapter: number
  verse: number
  text: string
}

export type ThemePreference = 'system' | 'light' | 'dark' | 'paper'
export type ReaderFontFamily = 'serif' | 'sans'

export interface AppSettings {
  verseOfTheDayEnabled: boolean
  verseOfTheDayHour: number
  verseOfTheDayMinute: number
  memorizeReminderEnabled: boolean
  memorizeReminderHour: number
  memorizeReminderMinute: number
  readingPlanReminderEnabled: boolean
  readingPlanReminderHour: number
  readingPlanReminderMinute: number
  theme: ThemePreference
  readerFontSize: number
  readerFontFamily: ReaderFontFamily
  votdCardDismissedOn: string | null
}

export interface BackupPayload {
  version: 1
  exportedAt: string
  annotations: VerseAnnotation[]
  presentations: Presentation[]
  slides: PresentationSlide[]
  memorizedVerses: MemorizedVerse[]
  reviewLogs: MemoryReviewLog[]
  readingPlanProgress: ReadingPlanProgress[]
  settings: AppSettings
  lastLocation: BibleLocation | null
}

export type ExerciseType = 'fillBlank' | 'wordDrag' | 'multipleChoice'

export type FillBlankSegment =
  | { kind: 'word'; text: string }
  | { kind: 'blank'; answer: string }

export type ExerciseState =
  | { type: 'fillBlank'; verse: MemorizedVerse; segments: FillBlankSegment[] }
  | { type: 'wordDrag'; verse: MemorizedVerse; shuffledWords: string[]; correctOrder: string[] }
  | { type: 'multipleChoice'; verse: MemorizedVerse; options: string[] }

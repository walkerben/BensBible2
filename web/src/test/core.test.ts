import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeEach, describe, expect, it } from 'vitest'
import { verseOfTheDayVerses } from '../data/verseOfTheDay'
import { allReadingPlans } from '../data/readingPlans'
import { formatVersesForCopy } from '../lib/copyFormat'
import { processSm2 } from '../lib/sm2'
import { parseNavigationTarget } from '../lib/search'
import { displayRange, verseKey } from '../lib/verseId'
import { exportBackup, importBackup, parseBackup } from '../lib/backup'
import { db, seedIfNeeded } from '../lib/db'
import { defaultSettings, saveSettings } from '../lib/settings'
import type { Book } from '../lib/types'

const here = dirname(fileURLToPath(import.meta.url))
const kjvDir = join(here, '../../public/bibles/kjv')

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(kjvDir, name), 'utf8')) as T
}

describe('KJV corpus', () => {
  it('contains 66 books, 1189 chapters, and 31102 verses', () => {
    const books = loadJson<string[]>('Books.json')
    expect(books).toHaveLength(66)
    let chapters = 0
    let verses = 0
    for (const name of books) {
      const book = loadJson<Book>(`${name.replaceAll(' ', '')}.json`)
      expect(book.book).toBe(name)
      chapters += book.chapters.length
      for (const chapter of book.chapters) {
        verses += chapter.verses.length
      }
    }
    expect(chapters).toBe(1189)
    expect(verses).toBe(31102)
  })
})

describe('Verse of the Day', () => {
  it('ports all 366 seasonal entries', () => {
    expect(verseOfTheDayVerses).toHaveLength(366)
    expect(verseOfTheDayVerses.map((entry) => entry.dayOfYear)).toEqual(
      Array.from({ length: 366 }, (_, index) => index + 1),
    )
    expect(verseOfTheDayVerses[0]).toMatchObject({
      dayOfYear: 1,
      bookName: 'Lamentations',
      chapter: 3,
      verse: 23,
    })
    expect(verseOfTheDayVerses[365]).toMatchObject({
      dayOfYear: 366,
      bookName: 'Revelation',
      chapter: 21,
      verse: 5,
    })
  })
})

describe('Reading plans', () => {
  it('builds the same 12 plans as the mobile apps', () => {
    expect(allReadingPlans).toHaveLength(12)
    expect(allReadingPlans.map((plan) => plan.id)).toEqual([
      'bible-sequential',
      'bible-chronological',
      'bible-blended',
      'new-testament-90',
      'gospels',
      'acts-paul',
      'letters-revelation',
      'torah',
      'wisdom-poetry',
      'major-prophets',
      'minor-prophets',
      'psalms-30',
    ])
    expect(allReadingPlans.map((plan) => plan.totalDays)).toEqual([
      365, 365, 365, 90, 89, 121, 56, 94, 93, 92, 34, 30,
    ])
    for (const plan of allReadingPlans) {
      expect(plan.days.length).toBeGreaterThan(0)
      expect(plan.days[0]?.dayNumber).toBeGreaterThanOrEqual(1)
    }
    // Mobile source sets Acts & Paul's Letters to 121 days, but the generator
    // only emits a day when the chapter slice is non-empty (115 chapters).
    expect(allReadingPlans.find((plan) => plan.id === 'acts-paul')?.days).toHaveLength(115)
  })
})

describe('reference parser', () => {
  const books = ['Genesis', 'Psalms', 'John', 'Song of Solomon']

  it('parses John 3:16', () => {
    expect(parseNavigationTarget('John 3:16', books)).toEqual({
      bookName: 'John',
      chapterNumber: 3,
      verseNumber: 16,
    })
  })

  it('maps Psalm 23 to Psalms', () => {
    expect(parseNavigationTarget('Psalm 23', books)).toEqual({
      bookName: 'Psalms',
      chapterNumber: 23,
      verseNumber: undefined,
    })
  })
})

describe('copy formatting', () => {
  it('matches the mobile clipboard format', () => {
    expect(formatVersesForCopy([{ number: 16, text: 'For God so loved the world' }], 'John 3:16')).toBe(
      'For God so loved the world\n\n— John 3:16',
    )
    expect(
      formatVersesForCopy(
        [
          { number: 1, text: 'In the beginning' },
          { number: 2, text: 'And the earth' },
        ],
        'Genesis 1:1-2',
      ),
    ).toBe('1 In the beginning\n2 And the earth\n\n— Genesis 1:1-2')
  })

  it('builds display ranges and annotation keys', () => {
    expect(verseKey({ book: 'John', chapter: 3, verse: 16 })).toBe('John:3:16')
    expect(
      displayRange([
        { book: 'John', chapter: 3, verse: 16 },
        { book: 'John', chapter: 3, verse: 17 },
        { book: 'John', chapter: 3, verse: 19 },
      ]),
    ).toBe('John 3:16-17, 19')
  })
})

describe('SM-2 scheduler', () => {
  it('advances intervals 1 then 6 then rounded ease product', () => {
    const first = processSm2(5, 0, 2.5, 1, new Date('2026-01-01T12:00:00'))
    expect(first.repetitions).toBe(1)
    expect(first.intervalDays).toBe(1)
    expect(first.easeFactor).toBeCloseTo(2.6)

    const second = processSm2(5, 1, first.easeFactor, first.intervalDays, new Date('2026-01-02T12:00:00'))
    expect(second.repetitions).toBe(2)
    expect(second.intervalDays).toBe(6)

    const third = processSm2(4, 2, second.easeFactor, second.intervalDays, new Date('2026-01-08T12:00:00'))
    expect(third.repetitions).toBe(3)
    expect(third.intervalDays).toBe(Math.round(6 * second.easeFactor))
  })

  it('resets to 1 day when quality is below 3 and never drops ease below 1.3', () => {
    const failed = processSm2(1, 4, 1.3, 20, new Date('2026-01-01T12:00:00'))
    expect(failed.repetitions).toBe(0)
    expect(failed.intervalDays).toBe(1)
    expect(failed.easeFactor).toBe(1.3)
  })
})

describe('JSON backup', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
    localStorage.clear()
    saveSettings(defaultSettings)
  })

  it('exports and reimports IndexedDB data and settings', async () => {
    await seedIfNeeded()
    await db.annotations.put({
      verseKey: 'John:3:16',
      bookName: 'John',
      chapterNumber: 3,
      verseNumber: 16,
      highlightColorRaw: 'yellow',
      noteText: 'Beloved verse',
      isBookmarked: true,
    })
    const exported = await exportBackup()
    expect(exported.annotations).toHaveLength(1)
    expect(exported.presentations[0]?.name).toBe('Roman Road')
    expect(exported.memorizedVerses).toHaveLength(7)

    await db.annotations.clear()
    await db.presentations.clear()
    const parsed = parseBackup(JSON.stringify(exported))
    await importBackup(parsed)

    expect(await db.annotations.get('John:3:16')).toMatchObject({
      highlightColorRaw: 'yellow',
      noteText: 'Beloved verse',
      isBookmarked: true,
    })
    expect(await db.presentations.count()).toBe(1)
    expect(await db.memorizedVerses.count()).toBe(7)
  })
})

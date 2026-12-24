import type { ReadingEntry, ReadingPlan, ReadingPlanDay } from '../lib/types'

const bibleBooks: [string, number][] = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34],
  ['Joshua', 24], ['Judges', 21], ['Ruth', 4], ['1 Samuel', 31], ['2 Samuel', 24],
  ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36],
  ['Ezra', 10], ['Nehemiah', 13], ['Esther', 10],
  ['Job', 42], ['Psalms', 150], ['Proverbs', 31], ['Ecclesiastes', 12], ['Song of Solomon', 8],
  ['Isaiah', 66], ['Jeremiah', 52], ['Lamentations', 5], ['Ezekiel', 48], ['Daniel', 12],
  ['Hosea', 14], ['Joel', 3], ['Amos', 9], ['Obadiah', 1], ['Jonah', 4], ['Micah', 7],
  ['Nahum', 3], ['Habakkuk', 3], ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28],
  ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13], ['Galatians', 6],
  ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5],
  ['2 Thessalonians', 3], ['1 Timothy', 6], ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1],
  ['Hebrews', 13], ['James', 5], ['1 Peter', 5], ['2 Peter', 3],
  ['1 John', 5], ['2 John', 1], ['3 John', 1], ['Jude', 1], ['Revelation', 22],
]

const otBooks = bibleBooks.slice(0, 39)
const ntBooks = bibleBooks.slice(39)

function distribute(entries: ReadingEntry[], days: number): ReadingPlanDay[] {
  const total = entries.length
  const result: ReadingPlanDay[] = []
  for (let day = 1; day <= days; day += 1) {
    const startIdx = Math.floor(((day - 1) * total) / days)
    const endIdx = Math.floor((day * total) / days)
    if (endIdx > startIdx) {
      result.push({ dayNumber: day, readings: entries.slice(startIdx, endIdx) })
    }
  }
  return result
}

function expand(segments: [string, number, number][]): ReadingEntry[] {
  return segments.flatMap(([book, start, end]) => {
    const readings: ReadingEntry[] = []
    for (let chapter = start; chapter <= end; chapter += 1) {
      readings.push({ bookName: book, chapter })
    }
    return readings
  })
}

function chronologicalSequence(): ReadingEntry[] {
  const segments: [string, number, number][] = [
    ['Genesis', 1, 11], ['Job', 1, 42], ['Genesis', 12, 50],
    ['Exodus', 1, 40], ['Leviticus', 1, 27], ['Numbers', 1, 36], ['Deuteronomy', 1, 34],
    ['Joshua', 1, 24], ['Judges', 1, 21], ['Ruth', 1, 4],
    ['1 Samuel', 1, 31], ['2 Samuel', 1, 24], ['Psalms', 1, 72],
    ['1 Kings', 1, 11], ['Proverbs', 1, 31], ['Ecclesiastes', 1, 12], ['Song of Solomon', 1, 8],
    ['1 Kings', 12, 22], ['2 Kings', 1, 25], ['1 Chronicles', 1, 29], ['2 Chronicles', 1, 36],
    ['Isaiah', 1, 66], ['Jeremiah', 1, 52], ['Lamentations', 1, 5], ['Ezekiel', 1, 48], ['Daniel', 1, 12],
    ['Hosea', 1, 14], ['Joel', 1, 3], ['Amos', 1, 9], ['Obadiah', 1, 1], ['Jonah', 1, 4],
    ['Micah', 1, 7], ['Nahum', 1, 3], ['Habakkuk', 1, 3], ['Zephaniah', 1, 3],
    ['Haggai', 1, 2], ['Zechariah', 1, 14], ['Malachi', 1, 4],
    ['Ezra', 1, 10], ['Nehemiah', 1, 13], ['Esther', 1, 10], ['Psalms', 73, 150],
    ['Matthew', 1, 28], ['Mark', 1, 16], ['Luke', 1, 24], ['John', 1, 21], ['Acts', 1, 28],
    ['Romans', 1, 16], ['1 Corinthians', 1, 16], ['2 Corinthians', 1, 13], ['Galatians', 1, 6],
    ['Ephesians', 1, 6], ['Philippians', 1, 4], ['Colossians', 1, 4],
    ['1 Thessalonians', 1, 5], ['2 Thessalonians', 1, 3], ['1 Timothy', 1, 6], ['2 Timothy', 1, 4],
    ['Titus', 1, 3], ['Philemon', 1, 1], ['Hebrews', 1, 13], ['James', 1, 5],
    ['1 Peter', 1, 5], ['2 Peter', 1, 3], ['1 John', 1, 5], ['2 John', 1, 1], ['3 John', 1, 1],
    ['Jude', 1, 1], ['Revelation', 1, 22],
  ]
  return expand(segments)
}

function chaptersFor(books: [string, number][]): ReadingEntry[] {
  return books.flatMap(([book, count]) => {
    const readings: ReadingEntry[] = []
    for (let chapter = 1; chapter <= count; chapter += 1) {
      readings.push({ bookName: book, chapter })
    }
    return readings
  })
}

function blendedSequence(): ReadingPlanDay[] {
  const otDays = distribute(chaptersFor(otBooks), 365)
  const ntDays = distribute(chaptersFor(ntBooks), 365)
  return Array.from({ length: 365 }, (_, index) => {
    const day = index + 1
    const ot = otDays.find((item) => item.dayNumber === day)?.readings ?? []
    const nt = ntDays.find((item) => item.dayNumber === day)?.readings ?? []
    return { dayNumber: day, readings: [...ot, ...nt] }
  })
}

function booksNamed(names: string[]): [string, number][] {
  return bibleBooks.filter(([name]) => names.includes(name))
}

export function planReferenceText(day: ReadingPlanDay): string {
  if (day.readings.length === 0) return ''
  const groups: { book: string; chapters: number[] }[] = []
  for (const entry of day.readings) {
    const last = groups[groups.length - 1]
    if (last && last.book === entry.bookName) {
      last.chapters.push(entry.chapter)
    } else {
      groups.push({ book: entry.bookName, chapters: [entry.chapter] })
    }
  }
  return groups
    .map((group) => {
      if (group.chapters.length === 1) return `${group.book} ${group.chapters[0]}`
      return `${group.book} ${group.chapters[0]}–${group.chapters[group.chapters.length - 1]}`
    })
    .join(', ')
}

export const allReadingPlans: ReadingPlan[] = (() => {
  const allEntries = chaptersFor(bibleBooks)
  const sequential: ReadingPlan = {
    id: 'bible-sequential',
    title: 'Bible in a Year — Sequential',
    description: 'Read through the entire Bible from Genesis to Revelation in one year.',
    category: 'Bible in a Year',
    totalDays: 365,
    days: distribute(allEntries, 365),
  }
  const chronological: ReadingPlan = {
    id: 'bible-chronological',
    title: 'Bible in a Year — Chronological',
    description: 'Read the Bible in the order events occurred historically.',
    category: 'Bible in a Year',
    totalDays: 365,
    days: distribute(chronologicalSequence(), 365),
  }
  const blended: ReadingPlan = {
    id: 'bible-blended',
    title: 'Bible in a Year — Blended',
    description: 'Each day includes both Old and New Testament readings.',
    category: 'Bible in a Year',
    totalDays: 365,
    days: blendedSequence(),
  }
  const ntEntries = chaptersFor(ntBooks)
  const nt90: ReadingPlan = {
    id: 'new-testament-90',
    title: 'New Testament in 90 Days',
    description: 'Read through the entire New Testament in just 90 days.',
    category: 'New Testament',
    totalDays: 90,
    days: distribute(ntEntries, 90),
  }
  const gospelEntries = chaptersFor(booksNamed(['Matthew', 'Mark', 'Luke', 'John']))
  const gospels: ReadingPlan = {
    id: 'gospels',
    title: 'The Gospels',
    description: 'Read all four Gospels — Matthew, Mark, Luke, and John.',
    category: 'New Testament',
    totalDays: 89,
    days: distribute(gospelEntries, 89),
  }
  const actsPaulEntries = chaptersFor(
    booksNamed([
      'Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
      'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians',
      '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon',
    ]),
  )
  const actsPaul: ReadingPlan = {
    id: 'acts-paul',
    title: "Acts & Paul's Letters",
    description: 'Follow Paul\'s missionary journeys and letters to the early churches.',
    category: 'New Testament',
    totalDays: 121,
    days: distribute(actsPaulEntries, 121),
  }
  const lettersRevEntries = chaptersFor(
    booksNamed(['Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude', 'Revelation']),
  )
  const lettersRev: ReadingPlan = {
    id: 'letters-revelation',
    title: 'Letters & Revelation',
    description: 'Read Hebrews through Revelation, including the general epistles and Apocalypse.',
    category: 'New Testament',
    totalDays: 56,
    days: distribute(lettersRevEntries, 56),
  }
  const torahEntries = chaptersFor(booksNamed(['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']))
  const torah: ReadingPlan = {
    id: 'torah',
    title: 'Torah — Five Books of Moses',
    description: 'Explore the foundation of Scripture through the Pentateuch.',
    category: 'Old Testament',
    totalDays: 94,
    days: distribute(torahEntries, 94),
  }
  const wisdomEntries = chaptersFor(booksNamed(['Job', 'Proverbs', 'Ecclesiastes', 'Song of Solomon']))
  const wisdom: ReadingPlan = {
    id: 'wisdom-poetry',
    title: 'Wisdom & Poetry',
    description: 'Journey through Job, Proverbs, Ecclesiastes, and Song of Solomon.',
    category: 'Old Testament',
    totalDays: 93,
    days: distribute(wisdomEntries, 93),
  }
  const majorProphetEntries = chaptersFor(booksNamed(['Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel']))
  const majorProphets: ReadingPlan = {
    id: 'major-prophets',
    title: 'The Major Prophets',
    description: 'Read Isaiah, Jeremiah, Lamentations, Ezekiel, and Daniel.',
    category: 'Old Testament',
    totalDays: 92,
    days: distribute(majorProphetEntries, 92),
  }
  const minorProphetEntries = chaptersFor(
    booksNamed(['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi']),
  )
  const minorProphets: ReadingPlan = {
    id: 'minor-prophets',
    title: 'The Minor Prophets',
    description: 'Read all twelve minor prophets, from Hosea to Malachi.',
    category: 'Old Testament',
    totalDays: 34,
    days: distribute(minorProphetEntries, 34),
  }
  const psalmsEntries = chaptersFor([['Psalms', 150]])
  const psalms30: ReadingPlan = {
    id: 'psalms-30',
    title: 'Psalms in 30 Days',
    description: 'Read all 150 Psalms in 30 days, five psalms each day.',
    category: 'Old Testament',
    totalDays: 30,
    days: distribute(psalmsEntries, 30),
  }
  return [
    sequential, chronological, blended,
    nt90, gospels, actsPaul, lettersRev,
    torah, wisdom, majorProphets, minorProphets, psalms30,
  ]
})()

export function completedDaysFromData(data: string): Set<number> {
  return new Set(
    data
      .split(',')
      .map((part) => Number.parseInt(part, 10))
      .filter((value) => Number.isInteger(value)),
  )
}

export function completedDaysToData(days: Set<number>): string {
  return [...days].sort((a, b) => a - b).join(',')
}

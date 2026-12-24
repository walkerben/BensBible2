import type { ExerciseState, ExerciseType, FillBlankSegment, MemorizedVerse } from './types'

const FALLBACKS = [
  'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.',
  'For all have sinned, and come short of the glory of God;',
  'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.',
]

export function selectExerciseType(verse: MemorizedVerse, lastExerciseType: ExerciseType | null): ExerciseType {
  if (verse.repetitions === 0) return 'multipleChoice'
  if (verse.repetitions === 1) return 'fillBlank'
  const all: ExerciseType[] = ['fillBlank', 'wordDrag', 'multipleChoice']
  const available = lastExerciseType ? all.filter((type) => type !== lastExerciseType) : all
  return available[Math.floor(Math.random() * available.length)] ?? 'fillBlank'
}

export function makeFillBlank(verse: MemorizedVerse): ExerciseState {
  const words = verse.verseText.split(' ')
  const count = words.length
  const blankCount = count < 10 ? 1 : count < 20 ? 2 : 3
  const step = Math.max(1, Math.floor(count / (blankCount + 1)))
  const blankIndices = new Set<number>()
  for (let i = 1; i <= blankCount; i += 1) {
    let idx = Math.min(i * step, count - 1)
    for (let offset = 0; offset < 5; offset += 1) {
      const candidate = (idx + offset) % count
      const stripped = (words[candidate] ?? '').replace(/[^A-Za-z]/g, '')
      if (stripped.length > 3) {
        idx = candidate
        break
      }
    }
    blankIndices.add(idx)
  }
  const segments: FillBlankSegment[] = words.map((word, index) =>
    blankIndices.has(index) ? { kind: 'blank', answer: word } : { kind: 'word', text: word },
  )
  return { type: 'fillBlank', verse, segments }
}

export function makeWordDrag(verse: MemorizedVerse): ExerciseState {
  const words = verse.verseText.split(' ')
  let shuffled = [...words].sort(() => Math.random() - 0.5)
  if (shuffled.join(' ') === words.join(' ') && words.length > 1) {
    shuffled = [...words].sort(() => Math.random() - 0.5)
  }
  return { type: 'wordDrag', verse, shuffledWords: shuffled, correctOrder: words }
}

export function makeMultipleChoice(verse: MemorizedVerse, allVerses: MemorizedVerse[]): ExerciseState {
  const distractors = allVerses
    .filter((item) => item.id !== verse.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((item) => item.verseText)
  const options = [verse.verseText, ...distractors]
  let fallbackIndex = 0
  while (options.length < 4) {
    options.push(FALLBACKS[fallbackIndex % FALLBACKS.length] ?? FALLBACKS[0] ?? '')
    fallbackIndex += 1
  }
  return { type: 'multipleChoice', verse, options: options.slice(0, 4).sort(() => Math.random() - 0.5) }
}

export function generateExercise(
  verse: MemorizedVerse,
  allVerses: MemorizedVerse[],
  lastExerciseType: ExerciseType | null,
): ExerciseState {
  const type = selectExerciseType(verse, lastExerciseType)
  if (type === 'multipleChoice') return makeMultipleChoice(verse, allVerses)
  if (type === 'fillBlank') return makeFillBlank(verse)
  return makeWordDrag(verse)
}

export function fillBlankMatches(given: string, answer: string): boolean {
  const trimmed = given.trim().toLowerCase()
  const stripped = answer.replace(/[,;:!?.]/g, '').toLowerCase()
  return trimmed === stripped || trimmed === answer.toLowerCase()
}

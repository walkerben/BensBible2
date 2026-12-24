import { useEffect, useMemo, useState } from 'react'
import { db } from '../lib/db'
import { fillBlankMatches, generateExercise } from '../lib/exercises'
import { processSm2 } from '../lib/sm2'
import type { ExerciseState, ExerciseType, MemorizedVerse } from '../lib/types'
import { memorizeVerseKey } from '../lib/verseId'

export function MemorizePage() {
  const [verses, setVerses] = useState<MemorizedVerse[]>([])
  const [session, setSession] = useState(false)

  async function reload() {
    setVerses(await db.memorizedVerses.orderBy('addedAt').toArray())
  }

  useEffect(() => {
    void reload()
  }, [])

  const due = verses.filter((verse) => verse.nextReviewDate <= Date.now())

  if (session) {
    return <PracticeSession due={due} all={verses} onDone={() => { setSession(false); void reload() }} />
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="reader-serif text-3xl">Memorize</h1>
        {due.length > 0 && (
          <button type="button" data-testid="start-practice" className="rounded-xl bg-[var(--accent)] px-4 py-2 text-white" onClick={() => setSession(true)}>
            Practice
          </button>
        )}
      </div>
      <p className="mb-4 text-[var(--text-muted)]">{verses.length} verses · {due.length} due today</p>
      {verses.map((verse) => (
        <article key={verse.id} className="mb-3 rounded-xl bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{verse.bookName} {verse.chapterNumber}:{verse.verseNumber}</h2>
            <span className="text-sm text-[var(--text-muted)]">{verse.nextReviewDate <= Date.now() ? 'Due' : `In ${verse.intervalDays}d`}</span>
          </div>
          <p className="mt-2 line-clamp-2 text-sm text-[var(--text-muted)]">{verse.verseText}</p>
          <button type="button" className="mt-2 text-sm" onClick={() => void db.memorizedVerses.delete(verse.id).then(reload)}>Delete</button>
        </article>
      ))}
    </div>
  )
}

function PracticeSession({
  due,
  all,
  onDone,
}: {
  due: MemorizedVerse[]
  all: MemorizedVerse[]
  onDone: () => void
}) {
  const queue = useMemo(() => [...due].sort(() => Math.random() - 0.5), [due])
  const [index, setIndex] = useState(0)
  const [exercise, setExercise] = useState<ExerciseState | null>(null)
  const [lastType, setLastType] = useState<ExerciseType | null>(null)
  const [correct, setCorrect] = useState(0)
  const [total, setTotal] = useState(0)
  const [overlay, setOverlay] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)

  useEffect(() => {
    const verse = queue[0]
    if (verse) setExercise(generateExercise(verse, all, null))
  }, [queue, all])

  async function submit(quality: number) {
    if (!exercise) return
    const verse = exercise.verse
    const result = processSm2(quality, verse.repetitions, verse.easeFactor, verse.intervalDays)
    await db.memorizedVerses.update(verse.id, {
      repetitions: result.repetitions,
      easeFactor: result.easeFactor,
      intervalDays: result.intervalDays,
      nextReviewDate: result.nextReviewDate,
      lastReviewedAt: Date.now(),
      totalReviews: verse.totalReviews + 1,
    })
    await db.reviewLogs.add({
      id: crypto.randomUUID(),
      verseKey: memorizeVerseKey(verse.bookName, verse.chapterNumber, verse.verseNumber),
      reviewedAt: Date.now(),
      quality,
      exerciseType: exercise.type,
    })
    setTotal((value) => value + 1)
    if (quality >= 4) setCorrect((value) => value + 1)
    setLastType(exercise.type)
    setOverlay(quality >= 3 ? 'Correct!' : 'Keep practicing')
    window.setTimeout(() => {
      setOverlay(null)
      const next = index + 1
      if (next >= queue.length) {
        setComplete(true)
        setExercise(null)
      } else {
        setIndex(next)
        const nextVerse = queue[next]
        if (nextVerse) setExercise(generateExercise(nextVerse, all, exercise.type))
      }
    }, 1500)
  }

  if (complete) {
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="reader-serif text-3xl">Session Complete!</h1>
        <p className="mt-3">{correct} / {total} correct</p>
        <p className="mt-1">{pct}% accuracy</p>
        <button type="button" className="mt-6 rounded-xl bg-[var(--accent)] px-4 py-2 text-white" onClick={onDone}>Done</button>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="mb-4 flex justify-between">
        <button type="button" onClick={onDone}>Close</button>
        <button type="button" onClick={() => {
          const next = index + 1
          if (next >= queue.length) setComplete(true)
          else {
            setIndex(next)
            const nextVerse = queue[next]
            if (nextVerse) setExercise(generateExercise(nextVerse, all, lastType))
          }
        }}>Skip</button>
      </div>
      <div className="mb-4 h-1 rounded bg-[var(--bg-muted)]">
        <div className="h-1 rounded bg-[var(--accent)]" style={{ width: `${(index / Math.max(queue.length, 1)) * 100}%` }} />
      </div>
      {exercise?.type === 'multipleChoice' && <MultipleChoice exercise={exercise} onSubmit={submit} />}
      {exercise?.type === 'fillBlank' && <FillBlank exercise={exercise} onSubmit={submit} />}
      {exercise?.type === 'wordDrag' && <WordOrder exercise={exercise} onSubmit={submit} />}
      {overlay && <p data-testid="practice-result" className="mt-4 text-center text-lg">{overlay}</p>}
    </div>
  )
}

function MultipleChoice({
  exercise,
  onSubmit,
}: {
  exercise: Extract<ExerciseState, { type: 'multipleChoice' }>
  onSubmit: (quality: number) => void
}) {
  return (
    <div data-testid="exercise-mc">
      <h2 className="reader-serif text-2xl">{exercise.verse.bookName} {exercise.verse.chapterNumber}:{exercise.verse.verseNumber}</h2>
      <p className="mb-4 text-[var(--text-muted)]">Which verse matches this reference?</p>
      {exercise.options.map((option) => (
        <button
          key={option}
          type="button"
          className="mb-2 block w-full rounded-xl bg-[var(--bg-elevated)] p-3 text-left"
          onClick={() => onSubmit(option === exercise.verse.verseText ? 5 : 1)}
        >
          {option}
        </button>
      ))}
    </div>
  )
}

function FillBlank({
  exercise,
  onSubmit,
}: {
  exercise: Extract<ExerciseState, { type: 'fillBlank' }>
  onSubmit: (quality: number) => void
}) {
  const blanks = exercise.segments.flatMap((segment, index) => (segment.kind === 'blank' ? [index] : []))
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [hint, setHint] = useState(false)

  return (
    <div data-testid="exercise-fill">
      <h2 className="reader-serif text-2xl">{exercise.verse.bookName} {exercise.verse.chapterNumber}:{exercise.verse.verseNumber}</h2>
      <p className="mb-4 text-[var(--text-muted)]">Fill in the blank</p>
      <div className="flex flex-wrap gap-2">
        {exercise.segments.map((segment, index) =>
          segment.kind === 'word' ? (
            <span key={index}>{segment.text}</span>
          ) : (
            <input
              key={index}
              className="w-28 rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1"
              value={answers[index] ?? ''}
              onChange={(event) => setAnswers((current) => ({ ...current, [index]: event.target.value }))}
            />
          ),
        )}
      </div>
      <div className="mt-4 flex justify-between">
        {!hint && (
          <button
            type="button"
            onClick={() => {
              setHint(true)
              const next = { ...answers }
              for (const index of blanks) {
                const segment = exercise.segments[index]
                if (segment?.kind === 'blank') next[index] = `${segment.answer.slice(0, 2)}…`
              }
              setAnswers(next)
            }}
          >
            Hint
          </button>
        )}
        <button
          type="button"
          className="rounded-lg bg-[var(--accent)] px-3 py-2 text-white"
          onClick={() => {
            const ok = blanks.every((index) => {
              const segment = exercise.segments[index]
              return segment?.kind === 'blank' && fillBlankMatches(answers[index] ?? '', segment.answer)
            })
            onSubmit(ok ? (hint ? 3 : 5) : 1)
          }}
        >
          Check
        </button>
      </div>
    </div>
  )
}

function WordOrder({
  exercise,
  onSubmit,
}: {
  exercise: Extract<ExerciseState, { type: 'wordDrag' }>
  onSubmit: (quality: number) => void
}) {
  const [bank, setBank] = useState(exercise.shuffledWords)
  const [arranged, setArranged] = useState<string[]>([])
  const [moves, setMoves] = useState(0)

  return (
    <div data-testid="exercise-order">
      <h2 className="reader-serif text-2xl">{exercise.verse.bookName} {exercise.verse.chapterNumber}:{exercise.verse.verseNumber}</h2>
      <p className="mb-3 text-[var(--text-muted)]">Arrange the words</p>
      <div className="mb-3 flex min-h-12 flex-wrap gap-2 rounded-xl bg-[var(--bg-muted)] p-3">
        {arranged.map((word, index) => (
          <button key={`${word}-${index}`} type="button" className="chip" onClick={() => {
            setArranged((current) => current.filter((_, i) => i !== index))
            setBank((current) => [...current, word])
            setMoves((value) => value + 1)
          }}>{word}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {bank.map((word, index) => (
          <button key={`${word}-${index}`} type="button" className="chip" onClick={() => {
            setBank((current) => current.filter((_, i) => i !== index))
            setArranged((current) => [...current, word])
          }}>{word}</button>
        ))}
      </div>
      <button
        type="button"
        className="mt-4 rounded-lg bg-[var(--accent)] px-3 py-2 text-white"
        disabled={arranged.length !== exercise.correctOrder.length}
        onClick={() => onSubmit(arranged.join(' ') === exercise.correctOrder.join(' ') ? (moves === 0 ? 5 : 4) : 1)}
      >
        Check
      </button>
    </div>
  )
}

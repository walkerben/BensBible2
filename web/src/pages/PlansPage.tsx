import { useEffect, useMemo, useState } from 'react'
import { ShareStudio } from '../components/ShareStudio'
import { VerseActionBar } from '../components/VerseActionBar'
import { allReadingPlans, completedDaysFromData, completedDaysToData, planReferenceText } from '../data/readingPlans'
import { loadChapter } from '../lib/bible'
import { formatVersesForCopy } from '../lib/copyFormat'
import { addMemorizedVerse, db, fetchChapterAnnotations, saveNote, setHighlight, startPlan, toggleBookmark } from '../lib/db'
import { HIGHLIGHT_COLORS, HIGHLIGHT_FILL, HIGHLIGHT_SOLID } from '../lib/highlights'
import { navigate } from '../lib/router'
import type { Chapter, HighlightColorName, ReadingPlan, ReadingPlanProgress, VerseAnnotation, VerseId } from '../lib/types'
import { displayRange, verseKey, verseNumber } from '../lib/verseId'

const CATEGORIES = ['Bible in a Year', 'New Testament', 'Old Testament']

export function PlansPage({ planId, day }: { planId?: string; day?: number }) {
  if (planId && day) return <DayReader planId={planId} dayNumber={day} />
  if (planId) return <PlanDetail planId={planId} />
  return <PlanList />
}

function PlanList() {
  const [progress, setProgress] = useState<ReadingPlanProgress[]>([])
  useEffect(() => {
    void db.readingPlanProgress.toArray().then(setProgress)
  }, [])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Reading Plans</h1>
      {CATEGORIES.map((category) => (
        <section key={category} className="mb-6">
          <h2 className="mb-2 text-sm uppercase tracking-wide text-[var(--gold)]">{category}</h2>
          {allReadingPlans.filter((plan) => plan.category === category).map((plan) => {
            const row = progress.find((item) => item.planId === plan.id)
            const done = row ? completedDaysFromData(row.completedDaysData).size : 0
            return (
              <button
                key={plan.id}
                type="button"
                data-testid={`plan-${plan.id}`}
                className="mb-3 block w-full rounded-2xl bg-[var(--bg-elevated)] p-4 text-left"
                onClick={() => navigate({ name: 'plans', planId: plan.id })}
              >
                <p className="font-semibold">{plan.title}</p>
                <p className="text-sm text-[var(--text-muted)]">{row ? `${done} / ${plan.totalDays} days` : plan.category}</p>
                {row && (
                  <div className="mt-2 h-1 rounded bg-[var(--bg-muted)]">
                    <div className="h-1 rounded bg-[var(--accent)]" style={{ width: `${(done / plan.totalDays) * 100}%` }} />
                  </div>
                )}
              </button>
            )
          })}
        </section>
      ))}
    </div>
  )
}

function PlanDetail({ planId }: { planId: string }) {
  const plan = allReadingPlans.find((item) => item.id === planId)
  const [progress, setProgress] = useState<ReadingPlanProgress | null>(null)

  async function reload() {
    setProgress((await db.readingPlanProgress.where('planId').equals(planId).first()) ?? null)
  }

  useEffect(() => {
    void reload()
    // Reload when the selected plan changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId])

  if (!plan) return <p className="p-6">Plan not found.</p>
  const completed = progress ? completedDaysFromData(progress.completedDaysData) : new Set<number>()
  const current = plan.days.find((item) => !completed.has(item.dayNumber))

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <button type="button" onClick={() => navigate({ name: 'plans' })}>Back</button>
      <h1 className="reader-serif mt-3 text-3xl">{plan.title}</h1>
      <p className="mt-2 text-[var(--text-muted)]">{plan.description}</p>
      {progress?.completedAt && <p className="mt-3 text-[var(--gold)]">Plan Complete!</p>}
      {!progress && (
        <button type="button" data-testid="start-plan" className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-white" onClick={() => void startPlan(plan.id).then(reload)}>
          Start Plan
        </button>
      )}
      {progress && current && (
        <button
          type="button"
          data-testid="continue-reading"
          className="mt-4 block w-full rounded-2xl bg-[var(--accent-soft)] p-4 text-left"
          onClick={() => navigate({ name: 'plans', planId: plan.id, day: current.dayNumber })}
        >
          Continue Reading · Day {current.dayNumber}
          <span className="mt-1 block text-sm text-[var(--text-muted)]">{planReferenceText(current)}</span>
        </button>
      )}
      <div className="mt-6">
        {plan.days.map((item) => (
          <button
            key={item.dayNumber}
            type="button"
            className="flex w-full items-center justify-between border-b border-[var(--border)] py-3 text-left"
            onClick={() => progress && navigate({ name: 'plans', planId: plan.id, day: item.dayNumber })}
          >
            <span>Day {item.dayNumber} · {planReferenceText(item)}</span>
            {completed.has(item.dayNumber) && <span>✓</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

function DayReader({ planId, dayNumber }: { planId: string; dayNumber: number }) {
  const plan = allReadingPlans.find((item) => item.id === planId)
  const day = plan?.days.find((item) => item.dayNumber === dayNumber)
  const [sections, setSections] = useState<{ bookName: string; chapter: number; data: Chapter }[]>([])
  const [annotations, setAnnotations] = useState<Record<string, VerseAnnotation>>({})
  const [selected, setSelected] = useState<VerseId[]>([])
  const [shareOpen, setShareOpen] = useState(false)
  const [highlightOpen, setHighlightOpen] = useState(false)

  async function reload() {
    if (!day) return
    const loaded = []
    const notes: Record<string, VerseAnnotation> = {}
    for (const reading of day.readings) {
      loaded.push({ bookName: reading.bookName, chapter: reading.chapter, data: await loadChapter(reading.bookName, reading.chapter) })
      Object.assign(notes, await fetchChapterAnnotations(reading.bookName, reading.chapter))
    }
    setSections(loaded)
    setAnnotations(notes)
  }

  useEffect(() => {
    void reload()
    // Reload when the selected plan day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planId, dayNumber])

  const selectedVerses = useMemo(() => {
    return selected
      .map((id) => {
        const section = sections.find((item) => item.bookName === id.book && item.chapter === id.chapter)
        const verse = section?.data.verses.find((item) => verseNumber(item) === id.verse)
        return verse ? { number: id.verse, text: verse.text, id } : null
      })
      .filter((item): item is { number: number; text: string; id: VerseId } => item !== null)
  }, [sections, selected])

  if (!plan || !day) return <p className="p-6">Day not found.</p>

  async function markComplete() {
    const progress = await db.readingPlanProgress.where('planId').equals(planId).first()
    if (!progress || !plan) return
    const days = completedDaysFromData(progress.completedDaysData)
    days.add(dayNumber)
    await db.readingPlanProgress.update(progress.id, {
      completedDaysData: completedDaysToData(days),
      completedAt: days.size >= plan.totalDays ? Date.now() : progress.completedAt,
    })
    navigate({ name: 'plans', planId })
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 pb-28">
      <button type="button" onClick={() => navigate({ name: 'plans', planId })}>Back</button>
      <h1 className="reader-serif mt-3 text-3xl">Day {dayNumber}</h1>
      {sections.map((section) => (
        <section key={`${section.bookName}-${section.chapter}`} className="mt-6">
          <h2 className="reader-serif text-2xl">{section.bookName} {section.chapter}</h2>
          {section.data.verses.map((verse) => {
            const id = { book: section.bookName, chapter: section.chapter, verse: verseNumber(verse) }
            const annotation = annotations[verseKey(id)]
            const isSelected = selected.some((item) => verseKey(item) === verseKey(id))
            return (
              <button
                key={verse.verse}
                type="button"
                className="mt-1 block w-full rounded px-1 py-1 text-left reader-serif"
                style={{
                  background: isSelected ? 'rgba(33,150,243,0.15)' : annotation?.highlightColorRaw ? HIGHLIGHT_FILL[annotation.highlightColorRaw] : 'transparent',
                }}
                onClick={() =>
                  setSelected((current) =>
                    current.some((item) => verseKey(item) === verseKey(id))
                      ? current.filter((item) => verseKey(item) !== verseKey(id))
                      : [...current, id],
                  )
                }
              >
                <sup className="mr-1 text-[var(--text-muted)]">{verse.verse}</sup>
                {verse.text}
              </button>
            )
          })}
        </section>
      ))}
      {selected.length === 0 && (
        <button type="button" data-testid="mark-complete" className="mt-6 w-full rounded-xl bg-[var(--accent)] py-3 text-white" onClick={() => void markComplete()}>
          Mark as Complete
        </button>
      )}
      {selected.length > 0 && (
        <VerseActionBar
          count={selected.length}
          onHighlight={() => setHighlightOpen(true)}
          onNote={() => {
            const first = selected[0]
            if (!first) return
            const text = window.prompt('Note', annotations[verseKey(first)]?.noteText ?? '')
            if (text != null) void saveNote(text, first).then(reload).then(() => setSelected([]))
          }}
          onBookmark={() => void toggleBookmark(selected).then(reload).then(() => setSelected([]))}
          onPresent={() => setSelected([])}
          onMemorize={() => {
            void Promise.all(selectedVerses.map((item) => addMemorizedVerse(item.id.book, item.id.chapter, item.id.verse, item.text))).then(() => setSelected([]))
          }}
          onCopy={() => {
            void navigator.clipboard.writeText(formatVersesForCopy(selectedVerses, displayRange(selected)))
            setSelected([])
          }}
          onShare={() => setShareOpen(true)}
          onClear={() => setSelected([])}
        />
      )}
      {highlightOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4">
          <div className="flex gap-3 rounded-2xl bg-[var(--bg-elevated)] p-4">
            {HIGHLIGHT_COLORS.map((color: HighlightColorName) => (
              <button key={color} type="button" className="h-10 w-10 rounded-full" style={{ background: HIGHLIGHT_SOLID[color] }} onClick={() => void setHighlight(color, selected).then(reload).then(() => { setSelected([]); setHighlightOpen(false) })} />
            ))}
          </div>
        </div>
      )}
      {shareOpen && <ShareStudio verses={selectedVerses} reference={displayRange(selected)} onClose={() => setShareOpen(false)} />}
    </div>
  )
}

export type { ReadingPlan }

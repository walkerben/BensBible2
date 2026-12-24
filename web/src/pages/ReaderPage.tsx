import { useEffect, useMemo, useRef, useState } from 'react'
import { BookPicker } from '../components/BookPicker'
import { ShareStudio } from '../components/ShareStudio'
import { VerseActionBar } from '../components/VerseActionBar'
import { HIGHLIGHT_COLORS, HIGHLIGHT_FILL, HIGHLIGHT_SOLID } from '../lib/highlights'
import { loadBook } from '../lib/bible'
import { addMemorizedVerse, addSlides, createPresentation, db, saveNote, setHighlight, toggleBookmark } from '../lib/db'
import { formatVersesForCopy } from '../lib/copyFormat'
import { navigate } from '../lib/router'
import type { HighlightColorName, VerseId } from '../lib/types'
import { displayRange, verseKey, verseNumber } from '../lib/verseId'
import { useAppState } from '../state/useAppState'
import { todaysVerse, todayKey } from '../lib/votd'

export function ReaderPage() {
  const { bookNames, location, chapter, annotations, settings, setSettings, reloadAnnotations, error } = useAppState()
  const [pickerOpen, setPickerOpen] = useState(false)
  const [aaOpen, setAaOpen] = useState(false)
  const [selected, setSelected] = useState<VerseId[]>([])
  const [highlightOpen, setHighlightOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [noteTarget, setNoteTarget] = useState<VerseId | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [presentOpen, setPresentOpen] = useState(false)
  const [flashVerse, setFlashVerse] = useState<number | null>(location.verseNumber ?? null)
  const touchStart = useRef<number | null>(null)
  const verse = todaysVerse()
  const showVotd = settings.votdCardDismissedOn !== todayKey()

  const selectedVerses = useMemo(() => {
    if (!chapter) return []
    return chapter.verses
      .map((item) => ({ number: verseNumber(item), text: item.text }))
      .filter((item) => selected.some((id) => id.verse === item.number))
      .sort((a, b) => a.number - b.number)
  }, [chapter, selected])

  useEffect(() => {
    setSelected([])
    setFlashVerse(location.verseNumber ?? null)
    if (location.verseNumber) {
      const timer = window.setTimeout(() => setFlashVerse(null), 1500)
      const node = document.getElementById(`verse-${location.verseNumber}`)
      node?.scrollIntoView({ block: 'start', behavior: 'smooth' })
      return () => window.clearTimeout(timer)
    }
    return undefined
  }, [location.bookName, location.chapterNumber, location.verseNumber])

  function toggleVerse(id: VerseId) {
    setSelected((current) =>
      current.some((item) => verseKey(item) === verseKey(id))
        ? current.filter((item) => verseKey(item) !== verseKey(id))
        : [...current, id],
    )
  }

  async function goChapter(delta: number) {
    const names = bookNames
    const index = names.indexOf(location.bookName)
    if (delta > 0) {
      const book = await loadBook(location.bookName)
      if (location.chapterNumber < book.chapters.length) {
        navigate({ name: 'read', book: location.bookName, chapter: location.chapterNumber + 1 })
      } else if (index >= 0 && index < names.length - 1) {
        navigate({ name: 'read', book: names[index + 1] ?? location.bookName, chapter: 1 })
      }
    } else if (location.chapterNumber > 1) {
      navigate({ name: 'read', book: location.bookName, chapter: location.chapterNumber - 1 })
    } else if (index > 0) {
      const prev = names[index - 1]
      if (!prev) return
      const book = await loadBook(prev)
      navigate({ name: 'read', book: prev, chapter: book.chapters.length })
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      if (event.key === 'ArrowRight') void goChapter(1)
      if (event.key === 'ArrowLeft') void goChapter(-1)
      if (event.key === 'Escape') {
        setSelected([])
        setPickerOpen(false)
        setShareOpen(false)
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        navigate({ name: 'search' })
      }
      if (event.key === '/' && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        navigate({ name: 'search' })
      }
      if (selected.length > 0 && ['1', '2', '3', '4', '5'].includes(event.key)) {
        const color = HIGHLIGHT_COLORS[Number(event.key) - 1]
        if (color) void applyHighlight(color)
      }
      if (event.key.toLowerCase() === 'c' && selected.length > 0 && !event.metaKey && !event.ctrlKey) {
        void copySelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // Keyboard handlers close over the latest reader state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookNames, location.bookName, location.chapterNumber, selected, selectedVerses])

  async function applyHighlight(color: HighlightColorName | null) {
    await setHighlight(color, selected)
    await reloadAnnotations()
    setSelected([])
    setHighlightOpen(false)
  }

  async function copySelected() {
    const text = formatVersesForCopy(selectedVerses, displayRange(selected))
    await navigator.clipboard.writeText(text)
  }

  const fontClass = settings.readerFontFamily === 'serif' ? 'reader-serif' : 'reader-sans'

  return (
    <div
      className="flex-1"
      onTouchStart={(event) => {
        touchStart.current = event.changedTouches[0]?.clientX ?? null
      }}
      onTouchEnd={(event) => {
        const start = touchStart.current
        const end = event.changedTouches[0]?.clientX
        if (start == null || end == null) return
        if (end - start > 60) void goChapter(-1)
        if (start - end > 60) void goChapter(1)
      }}
    >
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--bg)]/90 px-3 py-3 backdrop-blur sm:px-4">
        <button type="button" data-testid="prev-chapter" className="h-10 w-10 rounded-full border border-[var(--border)] text-xl" onClick={() => void goChapter(-1)} aria-label="Previous chapter">‹</button>
        <button type="button" data-testid="open-picker" className="reader-serif min-w-0 flex-1 truncate text-center text-xl" onClick={() => setPickerOpen(true)}>
          {location.bookName} {location.chapterNumber}
        </button>
        <div className="flex items-center gap-2">
          <button type="button" data-testid="aa-button" className="h-10 rounded-full border border-[var(--border)] px-3" onClick={() => setAaOpen((value) => !value)}>
            Aa
          </button>
          <button type="button" data-testid="next-chapter" className="h-10 w-10 rounded-full border border-[var(--border)] text-xl" onClick={() => void goChapter(1)} aria-label="Next chapter">›</button>
        </div>
      </header>

      {aaOpen && (
        <div data-testid="aa-popover" className="mx-4 mt-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <label className="block text-sm">
            Font size {settings.readerFontSize}
            <input
              type="range"
              min={14}
              max={28}
              value={settings.readerFontSize}
              onChange={(event) => setSettings({ ...settings, readerFontSize: Number(event.target.value) })}
              className="mt-2 w-full"
            />
          </label>
          <div className="mt-3 flex gap-2">
            <button type="button" className={`chip ${settings.readerFontFamily === 'serif' ? 'active' : ''}`} onClick={() => setSettings({ ...settings, readerFontFamily: 'serif' })}>Serif</button>
            <button type="button" className={`chip ${settings.readerFontFamily === 'sans' ? 'active' : ''}`} onClick={() => setSettings({ ...settings, readerFontFamily: 'sans' })}>Sans</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {(['system', 'light', 'dark', 'paper'] as const).map((theme) => (
              <button key={theme} type="button" className={`chip ${settings.theme === theme ? 'active' : ''}`} onClick={() => setSettings({ ...settings, theme })}>
                {theme}
              </button>
            ))}
          </div>
        </div>
      )}

      {showVotd && (
        <div data-testid="votd-card" className="mx-auto mt-4 max-w-[65ch] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-wide text-[var(--gold)]">Verse of the Day</p>
              <p className="reader-serif mt-1">{verse.bookName} {verse.chapter}:{verse.verse}</p>
              <p className="mt-2 text-[var(--text-muted)]">{verse.text}</p>
            </div>
            <button type="button" onClick={() => setSettings({ ...settings, votdCardDismissedOn: todayKey() })}>Dismiss</button>
          </div>
          <button
            type="button"
            className="mt-3 text-sm text-[var(--accent)]"
            onClick={() => navigate({ name: 'read', book: verse.bookName, chapter: verse.chapter, verse: verse.verse })}
          >
            Open in reader
          </button>
        </div>
      )}

      {error && <p className="p-4 text-[var(--danger)]">{error}</p>}

      <article className={`mx-auto max-w-[65ch] px-4 py-6 ${fontClass}`} style={{ fontSize: settings.readerFontSize, lineHeight: 1.75 }}>
        {chapter?.verses.map((item) => {
          const number = verseNumber(item)
          const id = { book: location.bookName, chapter: location.chapterNumber, verse: number }
          const annotation = annotations[verseKey(id)]
          const isSelected = selected.some((entry) => entry.verse === number)
          const background = flashVerse === number
            ? 'rgba(255, 235, 59, 0.4)'
            : isSelected
              ? 'rgba(33, 150, 243, 0.15)'
              : annotation?.highlightColorRaw
                ? HIGHLIGHT_FILL[annotation.highlightColorRaw]
                : 'transparent'
          return (
            <div
              key={item.verse}
              id={`verse-${number}`}
              data-testid={`verse-${number}`}
              className="mb-1 flex cursor-pointer gap-2 rounded px-1 py-0.5"
              style={{ background }}
              onClick={() => toggleVerse(id)}
            >
              <p className="flex-1">
                <sup className="mr-1 text-[0.7em] text-[var(--text-muted)]">{item.verse}</sup>
                {item.text}
              </p>
              {annotation?.isBookmarked && <span className="text-[#2196F3]" aria-label="Bookmarked">▮</span>}
              {annotation?.noteText && (
                <button
                  type="button"
                  className="text-[#FF9800]"
                  aria-label="Open note"
                  onClick={(event) => {
                    event.stopPropagation()
                    setNoteTarget(id)
                    setNoteText(annotation.noteText ?? '')
                    setNoteOpen(true)
                  }}
                >
                  ✎
                </button>
              )}
            </div>
          )
        })}
      </article>

      {selected.length > 0 && (
        <VerseActionBar
          count={selected.length}
          onHighlight={() => setHighlightOpen(true)}
          onNote={() => {
            const first = [...selected].sort((a, b) => a.verse - b.verse)[0]
            if (!first) return
            setNoteTarget(first)
            setNoteText(annotations[verseKey(first)]?.noteText ?? '')
            setNoteOpen(true)
          }}
          onBookmark={() => {
            void toggleBookmark(selected).then(() => reloadAnnotations()).then(() => setSelected([]))
          }}
          onPresent={() => setPresentOpen(true)}
          onMemorize={() => {
            void Promise.all(
              selectedVerses.map((item) => addMemorizedVerse(location.bookName, location.chapterNumber, item.number, item.text)),
            ).then(() => setSelected([]))
          }}
          onCopy={() => void copySelected()}
          onShare={() => setShareOpen(true)}
          onClear={() => setSelected([])}
        />
      )}

      {pickerOpen && (
        <BookPicker
          bookNames={bookNames}
          currentBook={location.bookName}
          currentChapter={location.chapterNumber}
          onClose={() => setPickerOpen(false)}
          onSelect={(book, chapterNumber) => {
            setPickerOpen(false)
            navigate({ name: 'read', book, chapter: chapterNumber })
          }}
        />
      )}

      {highlightOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4" onClick={() => setHighlightOpen(false)}>
          <div className="flex gap-3 rounded-2xl bg-[var(--bg-elevated)] p-4" onClick={(event) => event.stopPropagation()}>
            {HIGHLIGHT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                data-testid={`highlight-${color}`}
                aria-label={color}
                className="h-10 w-10 rounded-full"
                style={{ background: HIGHLIGHT_SOLID[color] }}
                onClick={() => void applyHighlight(color)}
              />
            ))}
            <button type="button" className="h-10 w-10 rounded-full border" onClick={() => void applyHighlight(null)}>×</button>
          </div>
        </div>
      )}

      {noteOpen && noteTarget && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-elevated)] p-4">
            <p className="mb-2 text-sm text-[var(--text-muted)]">{noteTarget.book} {noteTarget.chapter}:{noteTarget.verse}</p>
            <textarea data-testid="note-editor" className="h-40 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3" value={noteText} onChange={(event) => setNoteText(event.target.value)} />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setNoteOpen(false)}>Cancel</button>
              <button
                type="button"
                data-testid="save-note"
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-white"
                onClick={() => {
                  void saveNote(noteText, noteTarget).then(() => reloadAnnotations()).then(() => {
                    setNoteOpen(false)
                    setSelected([])
                  })
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {shareOpen && (
        <ShareStudio verses={selectedVerses} reference={displayRange(selected)} onClose={() => setShareOpen(false)} />
      )}

      {presentOpen && (
        <AddToPresentation
          verses={selectedVerses.map((item) => ({
            bookName: location.bookName,
            chapterNumber: location.chapterNumber,
            verseNumber: item.number,
            text: item.text,
          }))}
          onDone={() => {
            setPresentOpen(false)
            setSelected([])
          }}
        />
      )}
    </div>
  )
}

function AddToPresentation({
  verses,
  onDone,
}: {
  verses: { bookName: string; chapterNumber: number; verseNumber: number; text: string }[]
  onDone: () => void
}) {
  const [presentations, setPresentations] = useState<{ id: string; name: string }[]>([])
  const [name, setName] = useState('')

  useEffect(() => {
    void db.presentations.orderBy('createdAt').reverse().toArray().then(setPresentations)
  }, [])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-elevated)] p-4">
        <h2 className="mb-3 reader-serif text-xl">Add to Presentation</h2>
        <div className="mb-3 flex gap-2">
          <input className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} placeholder="New presentation" />
          <button
            type="button"
            className="rounded-lg bg-[var(--accent)] px-3 py-2 text-white"
            onClick={() => {
              if (!name.trim()) return
              void createPresentation(name.trim()).then((presentation) => addSlides(presentation.id, verses)).then(onDone)
            }}
          >
            Create
          </button>
        </div>
        {presentations.map((presentation) => (
          <button
            key={presentation.id}
            type="button"
            className="mb-2 block w-full rounded-lg bg-[var(--bg-muted)] px-3 py-2 text-left"
            onClick={() => void addSlides(presentation.id, verses).then(onDone)}
          >
            {presentation.name}
          </button>
        ))}
        <button type="button" className="mt-2" onClick={onDone}>Cancel</button>
      </div>
    </div>
  )
}

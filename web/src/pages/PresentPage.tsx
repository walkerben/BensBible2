import { useEffect, useState } from 'react'
import { createPresentation, db } from '../lib/db'
import { navigate } from '../lib/router'
import type { Presentation, PresentationSlide } from '../lib/types'

export function PresentPage({ presentationId }: { presentationId?: string }) {
  if (presentationId) return <PresentationDetail id={presentationId} />
  return <PresentationList />
}

function PresentationList() {
  const [rows, setRows] = useState<Presentation[]>([])
  const [name, setName] = useState('')

  async function reload() {
    setRows(await db.presentations.orderBy('createdAt').reverse().toArray())
  }

  useEffect(() => {
    void reload()
  }, [])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Presentations</h1>
      <div className="mb-4 flex gap-2">
        <input data-testid="presentation-name" className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2" value={name} onChange={(event) => setName(event.target.value)} placeholder="New presentation" />
        <button
          type="button"
          data-testid="create-presentation"
          className="rounded-xl bg-[var(--accent)] px-4 py-2 text-white"
          onClick={() => {
            if (!name.trim()) return
            void createPresentation(name.trim()).then(() => {
              setName('')
              return reload()
            })
          }}
        >
          Create
        </button>
      </div>
      {rows.map((row) => (
        <div key={row.id} className="mb-2 flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-4 py-3">
          <button type="button" onClick={() => navigate({ name: 'present', id: row.id })}>{row.name}</button>
          <button type="button" onClick={() => void db.presentations.delete(row.id).then(() => db.slides.where('presentationId').equals(row.id).delete()).then(reload)}>Delete</button>
        </div>
      ))}
    </div>
  )
}

function PresentationDetail({ id }: { id: string }) {
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [slides, setSlides] = useState<PresentationSlide[]>([])
  const [show, setShow] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  async function reload() {
    setPresentation((await db.presentations.get(id)) ?? null)
    const rows = await db.slides.where('presentationId').equals(id).toArray()
    setSlides(rows.sort((a, b) => a.order - b.order))
  }

  useEffect(() => {
    void reload()
    // Reload when the presentation id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function move(from: number, to: number) {
    if (to < 0 || to >= slides.length) return
    const next = [...slides]
    const [item] = next.splice(from, 1)
    if (!item) return
    next.splice(to, 0, item)
    await Promise.all(next.map((slide, index) => db.slides.update(slide.id, { order: index })))
    await reload()
  }

  if (show) return <Slideshow slides={slides} onDone={() => setShow(false)} />

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <button type="button" className="mb-3" onClick={() => navigate({ name: 'present' })}>Back</button>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="reader-serif text-3xl">{presentation?.name ?? 'Presentation'}</h1>
        <button type="button" data-testid="start-slideshow" className="rounded-xl bg-[var(--accent)] px-4 py-2 text-white" disabled={slides.length === 0} onClick={() => setShow(true)}>
          Present
        </button>
      </div>
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          draggable
          onDragStart={() => setDragIndex(index)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={() => {
            if (dragIndex != null) void move(dragIndex, index)
            setDragIndex(null)
          }}
          className="mb-2 rounded-xl bg-[var(--bg-elevated)] p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-[var(--text-muted)]">{slide.bookName} {slide.chapterNumber}:{slide.verseNumber}</p>
              <p className="line-clamp-2">{slide.verseText}</p>
            </div>
            <div className="flex gap-1">
              <button type="button" onClick={() => void move(index, index - 1)}>↑</button>
              <button type="button" onClick={() => void move(index, index + 1)}>↓</button>
              <button type="button" onClick={() => void db.slides.delete(slide.id).then(reload)}>Delete</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function Slideshow({ slides, onDone }: { slides: PresentationSlide[]; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const slide = slides[index]

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onDone()
      if (event.key === 'ArrowRight') setIndex((value) => Math.min(slides.length - 1, value + 1))
      if (event.key === 'ArrowLeft') setIndex((value) => Math.max(0, value - 1))
      if (event.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone, slides.length])

  if (!slide) return null

  return (
    <div data-testid="slideshow" className="fixed inset-0 z-50 flex flex-col bg-black px-8 py-10 text-white">
      <button type="button" className="self-end" onClick={onDone}>Done</button>
      <div className="mx-auto mt-8 h-1 w-full max-w-3xl rounded bg-white/30">
        <div className="h-1 rounded bg-white" style={{ width: `${((index + 1) / slides.length) * 100}%` }} />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <p className="mb-6 text-white/70">{slide.bookName} {slide.chapterNumber}:{slide.verseNumber}</p>
        <p className="reader-serif max-w-3xl text-3xl leading-relaxed">{slide.verseText}</p>
      </div>
      <div className="flex items-center justify-between">
        <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>Previous</button>
        <span>{index + 1} / {slides.length}</span>
        <button type="button" disabled={index === slides.length - 1} onClick={() => setIndex((value) => value + 1)}>Next</button>
      </div>
    </div>
  )
}

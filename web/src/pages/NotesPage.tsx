import { useEffect, useState } from 'react'
import { fetchAllNotes, saveNote } from '../lib/db'
import { navigate } from '../lib/router'
import type { VerseAnnotation } from '../lib/types'

export function NotesPage() {
  const [rows, setRows] = useState<VerseAnnotation[]>([])
  const [editing, setEditing] = useState<VerseAnnotation | null>(null)
  const [text, setText] = useState('')

  async function reload() {
    setRows(await fetchAllNotes())
  }

  useEffect(() => {
    void reload()
  }, [])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Notes</h1>
      {rows.length === 0 && <p className="text-[var(--text-muted)]">Your verse notes will appear here.</p>}
      {rows.map((item) => (
        <article key={item.verseKey} className="border-b border-[var(--border)] py-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className="font-semibold"
              onClick={() => navigate({ name: 'read', book: item.bookName, chapter: item.chapterNumber, verse: item.verseNumber })}
            >
              {item.bookName} {item.chapterNumber}:{item.verseNumber}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => { setEditing(item); setText(item.noteText ?? '') }}>Edit</button>
              <button type="button" onClick={() => void saveNote('', { book: item.bookName, chapter: item.chapterNumber, verse: item.verseNumber }).then(reload)}>Delete</button>
            </div>
          </div>
          <p className="mt-1 line-clamp-2 text-sm text-[var(--text-muted)]">{item.noteText}</p>
        </article>
      ))}
      {editing && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-elevated)] p-4">
            <textarea className="h-40 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3" value={text} onChange={(event) => setText(event.target.value)} />
            <div className="mt-3 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)}>Cancel</button>
              <button
                type="button"
                className="rounded-lg bg-[var(--accent)] px-3 py-2 text-white"
                onClick={() => {
                  void saveNote(text, { book: editing.bookName, chapter: editing.chapterNumber, verse: editing.verseNumber }).then(() => {
                    setEditing(null)
                    return reload()
                  })
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

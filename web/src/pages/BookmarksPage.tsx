import { useEffect, useState } from 'react'
import { fetchAllBookmarks, removeBookmark } from '../lib/db'
import { navigate } from '../lib/router'
import type { VerseAnnotation } from '../lib/types'

export function BookmarksPage() {
  const [rows, setRows] = useState<VerseAnnotation[]>([])

  async function reload() {
    setRows(await fetchAllBookmarks())
  }

  useEffect(() => {
    void reload()
  }, [])

  const groups = rows.reduce<Record<string, VerseAnnotation[]>>((acc, row) => {
    acc[row.bookName] = [...(acc[row.bookName] ?? []), row]
    return acc
  }, {})

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Bookmarks</h1>
      {rows.length === 0 && <p className="text-[var(--text-muted)]">Bookmarked verses will appear here.</p>}
      {Object.entries(groups).map(([book, items]) => (
        <section key={book} className="mb-5">
          <h2 className="mb-2 text-sm uppercase tracking-wide text-[var(--text-muted)]">{book}</h2>
          {items.map((item) => (
            <div key={item.verseKey} className="flex items-center justify-between border-b border-[var(--border)] py-3">
              <button
                type="button"
                onClick={() => navigate({ name: 'read', book: item.bookName, chapter: item.chapterNumber, verse: item.verseNumber })}
              >
                {item.bookName} {item.chapterNumber}:{item.verseNumber}
              </button>
              <button type="button" onClick={() => void removeBookmark(item).then(reload)}>Remove</button>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

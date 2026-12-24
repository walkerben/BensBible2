import { useMemo, useState } from 'react'
import { BOOK_GROUPS, PICKER_SECTIONS, filterBooks, type BookGroupId } from '../data/bookGroups'
import { loadBook } from '../lib/bible'

export function BookPicker({
  bookNames,
  currentBook,
  currentChapter,
  onSelect,
  onClose,
}: {
  bookNames: string[]
  currentBook: string
  currentChapter: number
  onSelect: (book: string, chapter: number) => void
  onClose: () => void
}) {
  const [group, setGroup] = useState<BookGroupId>('all')
  const [selectedBook, setSelectedBook] = useState<string | null>(null)
  const [chapterCount, setChapterCount] = useState(0)

  const visibleBooks = useMemo(() => filterBooks(group, bookNames), [group, bookNames])

  async function openBook(name: string) {
    const book = await loadBook(name)
    setSelectedBook(name)
    setChapterCount(book.chapters.length)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <div
        data-testid="book-picker"
        className="flex h-full w-full max-w-xl flex-col bg-[var(--bg-elevated)] shadow-[var(--shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <button type="button" onClick={() => (selectedBook ? setSelectedBook(null) : onClose())}>
            {selectedBook ? 'Back' : 'Cancel'}
          </button>
          <h2 className="reader-serif text-xl">{selectedBook ?? 'Books'}</h2>
          <span className="w-12" />
        </div>
        {!selectedBook ? (
          <>
            <div className="flex gap-2 overflow-x-auto px-4 py-3">
              {BOOK_GROUPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${group === item.id ? 'active' : ''}`}
                  aria-pressed={group === item.id}
                  onClick={() => setGroup(item.id)}
                >
                  {item.displayName}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-6">
              {group === 'all'
                ? PICKER_SECTIONS.map((section) => (
                    <section key={section.id} className="mb-4">
                      <h3 className="px-3 py-2 text-xs uppercase tracking-wide text-[var(--text-muted)]">{section.displayName}</h3>
                      {filterBooks(section.id, bookNames).map((name) => (
                        <BookRow key={name} name={name} current={name === currentBook} onClick={() => void openBook(name)} />
                      ))}
                    </section>
                  ))
                : visibleBooks.map((name) => (
                    <BookRow key={name} name={name} current={name === currentBook} onClick={() => void openBook(name)} />
                  ))}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-5 gap-3 overflow-y-auto p-4">
            {Array.from({ length: chapterCount }, (_, index) => index + 1).map((number) => {
              const current = selectedBook === currentBook && number === currentChapter
              return (
                <button
                  key={number}
                  type="button"
                  data-testid={`chapter-${number}`}
                  className={`rounded-lg py-3 ${current ? 'bg-[var(--accent)] text-white' : 'bg-[var(--bg-muted)]'}`}
                  onClick={() => onSelect(selectedBook, number)}
                >
                  {number}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function BookRow({ name, current, onClick }: { name: string; current: boolean; onClick: () => void }) {
  return (
    <button type="button" className="flex w-full items-center justify-between rounded-lg px-3 py-2 hover:bg-[var(--accent-soft)]" onClick={onClick}>
      <span>{name}</span>
      {current && <span className="text-[var(--gold)]">✓</span>}
    </button>
  )
}

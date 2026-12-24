import { useEffect, useState } from 'react'
import { BOOK_GROUPS, type BookGroupId } from '../data/bookGroups'
import { loadAllBooks, loadBookNames } from '../lib/bible'
import { navigate } from '../lib/router'
import { parseNavigationTarget, searchBooks } from '../lib/search'
import type { BibleLocation, SearchMode, SearchResult } from '../lib/types'

export function SearchPage() {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<SearchMode>('phrase')
  const [group, setGroup] = useState<BookGroupId>('all')
  const [results, setResults] = useState<SearchResult[]>([])
  const [target, setTarget] = useState<BibleLocation | null>(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setResults([])
      setTarget(null)
      setSearching(false)
      return
    }
    setSearching(true)
    const handle = window.setTimeout(() => {
      void (async () => {
        const names = await loadBookNames()
        const books = await loadAllBooks()
        setTarget(parseNavigationTarget(trimmed, names))
        setResults(searchBooks(books, trimmed, mode, group, names))
        setSearching(false)
      })()
    }, 300)
    return () => window.clearTimeout(handle)
  }, [query, mode, group])

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Search</h1>
      <input
        data-testid="search-input"
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search the Bible"
        className="mb-3 w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-3"
      />
      <div className="mb-3 flex gap-2">
        <button type="button" className={`chip ${mode === 'phrase' ? 'active' : ''}`} onClick={() => setMode('phrase')}>Phrase</button>
        <button type="button" className={`chip ${mode === 'allWords' ? 'active' : ''}`} onClick={() => setMode('allWords')}>All Words</button>
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        {BOOK_GROUPS.map((item) => (
          <button key={item.id} type="button" className={`chip ${group === item.id ? 'active' : ''}`} onClick={() => setGroup(item.id)}>
            {item.displayName}
          </button>
        ))}
      </div>
      {!query.trim() && <p className="text-[var(--text-muted)]">Search for words or phrases across all 66 books.</p>}
      {searching && <p>Searching...</p>}
      {!searching && query.trim() && results.length === 0 && !target && <p>No results for “{query}”</p>}
      {target && (
        <button
          type="button"
          data-testid="search-jump"
          className="mb-3 block w-full rounded-xl bg-[var(--accent-soft)] px-4 py-3 text-left"
          onClick={() => navigate({ name: 'read', book: target.bookName, chapter: target.chapterNumber, verse: target.verseNumber })}
        >
          Go to {target.bookName} {target.chapterNumber}{target.verseNumber ? `:${target.verseNumber}` : ''}
        </button>
      )}
      <ul>
        {results.map((result) => (
          <li key={`${result.bookName}-${result.chapter}-${result.verse}`}>
            <button
              type="button"
              className="w-full border-b border-[var(--border)] py-3 text-left"
              onClick={() => navigate({ name: 'read', book: result.bookName, chapter: result.chapter, verse: result.verse })}
            >
              <p className="font-semibold">{result.bookName} {result.chapter}:{result.verse}</p>
              <p className="line-clamp-2 text-sm text-[var(--text-muted)]">{result.text}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

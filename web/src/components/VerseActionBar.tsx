export function VerseActionBar({
  count,
  onHighlight,
  onNote,
  onBookmark,
  onPresent,
  onMemorize,
  onCopy,
  onShare,
  onClear,
}: {
  count: number
  onHighlight: () => void
  onNote: () => void
  onBookmark: () => void
  onPresent: () => void
  onMemorize: () => void
  onCopy: () => void
  onShare: () => void
  onClear: () => void
}) {
  const actions = [
    ['Highlight', onHighlight],
    ['Note', onNote],
    ['Bookmark', onBookmark],
    ['Present', onPresent],
    ['Memorize', onMemorize],
    ['Copy', onCopy],
    ['Share', onShare],
  ] as const

  return (
    <div
      data-testid="verse-action-bar"
      className="fixed inset-x-3 bottom-20 z-20 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]/95 p-3 shadow-[var(--shadow)] backdrop-blur lg:bottom-6 lg:left-72"
    >
      <div className="flex flex-wrap items-center gap-2">
        {actions.map(([label, handler]) => (
          <button key={label} type="button" data-testid={`action-${label.toLowerCase()}`} className="rounded-lg bg-[var(--bg-muted)] px-3 py-2 text-sm" onClick={handler}>
            {label}
          </button>
        ))}
        <span className="ml-auto text-sm text-[var(--text-muted)]">{count} selected</span>
        <button type="button" className="text-sm text-[var(--text-muted)]" onClick={onClear}>
          Deselect
        </button>
      </div>
    </div>
  )
}

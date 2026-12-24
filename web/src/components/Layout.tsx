import { useState, type ReactNode } from 'react'
import { navigate, type AppRoute } from '../lib/router'
import { loadLastLocation } from '../lib/settings'

const DESTINATIONS: { route: AppRoute; label: string; short: string }[] = [
  { route: { name: 'read', book: 'Genesis', chapter: 1 }, label: 'Read', short: 'Read' },
  { route: { name: 'search' }, label: 'Search', short: 'Search' },
  { route: { name: 'bookmarks' }, label: 'Bookmarks', short: 'Saved' },
  { route: { name: 'notes' }, label: 'Notes', short: 'Notes' },
  { route: { name: 'present' }, label: 'Present', short: 'Present' },
  { route: { name: 'memorize' }, label: 'Memorize', short: 'Memory' },
  { route: { name: 'plans' }, label: 'Reading Plans', short: 'Plans' },
]

function isActive(current: AppRoute, item: AppRoute): boolean {
  return current.name === item.name
}

export function Layout({
  route,
  children,
}: {
  route: AppRoute
  children: ReactNode
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreActive = ['present', 'memorize', 'plans', 'settings'].includes(route.name)

  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--text)] lg:flex">
      <aside
        className={`hidden lg:flex lg:flex-col border-r border-[var(--border)] bg-[var(--bg-elevated)] ${collapsed ? 'w-20' : 'w-64'} transition-[width]`}
      >
        <div className="flex items-center justify-between px-4 py-5">
          {!collapsed && (
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--gold)]">King James Version</p>
              <h1 className="reader-serif text-2xl">Ben&apos;s Bible</h1>
            </div>
          )}
          <button
            type="button"
            className="rounded-full border border-[var(--border)] px-2 py-1 text-sm"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? '›' : '‹'}
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {DESTINATIONS.map((item) => (
            <button
              key={item.label}
              type="button"
              data-testid={`nav-${item.route.name}`}
              onClick={() => {
                if (item.route.name === 'read') {
                  const last = loadLastLocation()
                  navigate({ name: 'read', book: last.bookName, chapter: last.chapterNumber, verse: last.verseNumber })
                  return
                }
                navigate(item.route)
              }}
              className={`rounded-xl px-3 py-2 text-left ${isActive(route, item.route) ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--accent-soft)]'}`}
            >
              {collapsed ? item.short : item.label}
            </button>
          ))}
        </nav>
        <div className="p-3">
          <button
            type="button"
            data-testid="nav-settings"
            onClick={() => navigate({ name: 'settings' })}
            className={`w-full rounded-xl px-3 py-2 text-left ${route.name === 'settings' ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--accent-soft)]'}`}
          >
            {collapsed ? 'Set' : 'Settings'}
          </button>
        </div>
      </aside>

      <div className="flex min-h-svh flex-1 flex-col pb-20 lg:pb-0">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--bg-elevated)] lg:hidden">
        {DESTINATIONS.slice(0, 4).map((item) => (
          <button
            key={item.label}
            type="button"
            data-testid={`mobile-nav-${item.route.name}`}
            onClick={() => {
              if (item.route.name === 'read') {
                const last = loadLastLocation()
                navigate({ name: 'read', book: last.bookName, chapter: last.chapterNumber, verse: last.verseNumber })
                return
              }
              navigate(item.route)
            }}
            className={`py-3 text-xs ${isActive(route, item.route) ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-muted)]'}`}
          >
            {item.short}
          </button>
        ))}
        <button
          type="button"
          data-testid="mobile-nav-more"
          onClick={() => setMoreOpen(true)}
          className={`py-3 text-xs ${moreActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-muted)]'}`}
        >
          More
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMoreOpen(false)}>
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-[var(--bg-elevated)] p-4"
            onClick={(event) => event.stopPropagation()}
          >
            {DESTINATIONS.slice(4).concat([{ route: { name: 'settings' }, label: 'Settings', short: 'Settings' }]).map((item) => (
              <button
                key={item.label}
                type="button"
                className="block w-full rounded-xl px-3 py-3 text-left hover:bg-[var(--accent-soft)]"
                onClick={() => {
                  navigate(item.route)
                  setMoreOpen(false)
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { AppStateContext } from './useAppState'
import { loadBookNames, loadChapter } from '../lib/bible'
import { db, fetchChapterAnnotations, seedIfNeeded } from '../lib/db'
import { scheduleReminders } from '../lib/notifications'
import { loadLastLocation, loadSettings, saveLastLocation, saveSettings } from '../lib/settings'
import type { AppSettings, BibleLocation, Chapter, VerseAnnotation } from '../lib/types'
import { parseHash, type AppRoute } from '../lib/router'

function applyTheme(settings: AppSettings): void {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const theme = settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : settings.theme
  document.documentElement.dataset.theme = theme
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash))
  const [settings, setSettingsState] = useState<AppSettings>(() => loadSettings())
  const [bookNames, setBookNames] = useState<string[]>([])
  const [location, setLocationState] = useState<BibleLocation>(() => loadLastLocation())
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [annotations, setAnnotations] = useState<Record<string, VerseAnnotation>>({})
  const [error, setError] = useState<string | null>(null)

  const reloadAnnotations = useCallback(async () => {
    const rows = await fetchChapterAnnotations(location.bookName, location.chapterNumber)
    setAnnotations(rows)
  }, [location.bookName, location.chapterNumber])

  const setLocation = useCallback(async (next: BibleLocation) => {
    setLocationState(next)
    saveLastLocation(next)
    try {
      const loaded = await loadChapter(next.bookName, next.chapterNumber)
      setChapter(loaded)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load chapter')
    }
  }, [])

  const setSettings = useCallback((next: AppSettings) => {
    setSettingsState(next)
    saveSettings(next)
    applyTheme(next)
  }, [])

  const refreshRoute = useCallback(() => {
    setRoute(parseHash(window.location.hash))
  }, [])

  useEffect(() => {
    applyTheme(settings)
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme(loadSettings())
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [settings])

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    if (!window.location.hash) window.location.hash = '#/read'
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await seedIfNeeded()
        const names = await loadBookNames()
        if (cancelled) return
        setBookNames(names)
        const start = route.name === 'read'
          ? { bookName: route.book, chapterNumber: route.chapter, verseNumber: route.verse }
          : loadLastLocation()
        await setLocation(start)
        setReady(true)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not start')
      }
    })()
    return () => {
      cancelled = true
    }
    // Initial boot only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (route.name === 'read') {
      void setLocation({
        bookName: route.book,
        chapterNumber: route.chapter,
        verseNumber: route.verse,
      })
    }
  }, [route, setLocation])

  useEffect(() => {
    void reloadAnnotations()
  }, [reloadAnnotations])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const dueCount = await db.memorizedVerses.filter((verse) => verse.nextReviewDate <= Date.now()).count()
      const active = await db.readingPlanProgress.filter((plan) => plan.completedAt == null).count()
      if (!cancelled) scheduleReminders(settings, dueCount, active > 0)
    })()
    return () => {
      cancelled = true
    }
  }, [settings])

  const value = useMemo(
    () => ({
      ready,
      route,
      settings,
      bookNames,
      location,
      chapter,
      annotations,
      error,
      setSettings,
      setLocation,
      reloadAnnotations,
      refreshRoute,
    }),
    [ready, route, settings, bookNames, location, chapter, annotations, error, setSettings, setLocation, reloadAnnotations, refreshRoute],
  )

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

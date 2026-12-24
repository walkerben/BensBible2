import { Layout } from './components/Layout'
import { BookmarksPage } from './pages/BookmarksPage'
import { MemorizePage } from './pages/MemorizePage'
import { NotesPage } from './pages/NotesPage'
import { PlansPage } from './pages/PlansPage'
import { PresentPage } from './pages/PresentPage'
import { ReaderPage } from './pages/ReaderPage'
import { SearchPage } from './pages/SearchPage'
import { SettingsPage } from './pages/SettingsPage'
import { AppStateProvider } from './state/AppState'
import { useAppState } from './state/useAppState'

function Shell() {
  const { ready, route, error } = useAppState()
  if (!ready) {
    return <div className="flex min-h-svh items-center justify-center">Loading scripture…</div>
  }
  return (
    <Layout route={route}>
      {error && route.name !== 'read' && <p className="p-4 text-[var(--danger)]">{error}</p>}
      {route.name === 'read' && <ReaderPage />}
      {route.name === 'search' && <SearchPage />}
      {route.name === 'bookmarks' && <BookmarksPage />}
      {route.name === 'notes' && <NotesPage />}
      {route.name === 'present' && <PresentPage presentationId={route.id} />}
      {route.name === 'memorize' && <MemorizePage />}
      {route.name === 'plans' && <PlansPage planId={route.planId} day={route.day} />}
      {route.name === 'settings' && <SettingsPage />}
    </Layout>
  )
}

export default function App() {
  return (
    <AppStateProvider>
      <Shell />
    </AppStateProvider>
  )
}

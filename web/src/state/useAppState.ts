import { createContext, useContext } from 'react'
import type { AppSettings, BibleLocation, Chapter, VerseAnnotation } from '../lib/types'
import type { AppRoute } from '../lib/router'

export interface AppStateValue {
  ready: boolean
  route: AppRoute
  settings: AppSettings
  bookNames: string[]
  location: BibleLocation
  chapter: Chapter | null
  annotations: Record<string, VerseAnnotation>
  error: string | null
  setSettings: (next: AppSettings) => void
  setLocation: (location: BibleLocation) => Promise<void>
  reloadAnnotations: () => Promise<void>
  refreshRoute: () => void
}

export const AppStateContext = createContext<AppStateValue | null>(null)

export function useAppState(): AppStateValue {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState must be used within AppStateProvider')
  return value
}

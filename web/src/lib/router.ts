export type AppRoute =
  | { name: 'read'; book: string; chapter: number; verse?: number }
  | { name: 'search' }
  | { name: 'bookmarks' }
  | { name: 'notes' }
  | { name: 'present'; id?: string }
  | { name: 'memorize' }
  | { name: 'plans'; planId?: string; day?: number }
  | { name: 'settings' }

export function parseHash(hash: string): AppRoute {
  const raw = hash.replace(/^#/, '') || '/read'
  const parts = raw.split('/').filter(Boolean).map((part) => decodeURIComponent(part))
  const head = parts[0] ?? 'read'
  if (head === 'read') {
    const book = parts[1] ?? 'Genesis'
    const chapter = Number.parseInt(parts[2] ?? '1', 10) || 1
    const verse = parts[3] ? Number.parseInt(parts[3], 10) : undefined
    return { name: 'read', book, chapter, verse: Number.isInteger(verse) ? verse : undefined }
  }
  if (head === 'present') return { name: 'present', id: parts[1] }
  if (head === 'plans') {
    const day = parts[2] ? Number.parseInt(parts[2], 10) : undefined
    return { name: 'plans', planId: parts[1], day: Number.isInteger(day) ? day : undefined }
  }
  if (head === 'search' || head === 'bookmarks' || head === 'notes' || head === 'memorize' || head === 'settings') {
    return { name: head }
  }
  return { name: 'read', book: 'Genesis', chapter: 1 }
}

export function routeToHash(route: AppRoute): string {
  switch (route.name) {
    case 'read': {
      const book = encodeURIComponent(route.book)
      const verse = route.verse ? `/${route.verse}` : ''
      return `#/read/${book}/${route.chapter}${verse}`
    }
    case 'present':
      return route.id ? `#/present/${encodeURIComponent(route.id)}` : '#/present'
    case 'plans':
      if (route.planId && route.day) return `#/plans/${encodeURIComponent(route.planId)}/${route.day}`
      if (route.planId) return `#/plans/${encodeURIComponent(route.planId)}`
      return '#/plans'
    default:
      return `#/${route.name}`
  }
}

export function navigate(route: AppRoute): void {
  const next = routeToHash(route)
  if (window.location.hash !== next) {
    window.location.hash = next
  }
}

export type BookGroupId =
  | 'all'
  | 'oldTestament'
  | 'newTestament'
  | 'law'
  | 'history'
  | 'poetry'
  | 'prophets'
  | 'gospels'
  | 'acts'
  | 'epistles'
  | 'revelation'

export interface BookGroup {
  id: BookGroupId
  displayName: string
  start: number
  end: number
}

export const BOOK_GROUPS: BookGroup[] = [
  { id: 'all', displayName: 'All', start: 0, end: 65 },
  { id: 'oldTestament', displayName: 'Old Testament', start: 0, end: 38 },
  { id: 'newTestament', displayName: 'New Testament', start: 39, end: 65 },
  { id: 'law', displayName: 'Law', start: 0, end: 4 },
  { id: 'history', displayName: 'History', start: 5, end: 16 },
  { id: 'poetry', displayName: 'Poetry', start: 17, end: 21 },
  { id: 'prophets', displayName: 'Prophets', start: 22, end: 38 },
  { id: 'gospels', displayName: 'Gospels', start: 39, end: 42 },
  { id: 'acts', displayName: 'Acts', start: 43, end: 43 },
  { id: 'epistles', displayName: 'Epistles', start: 44, end: 64 },
  { id: 'revelation', displayName: 'Revelation', start: 65, end: 65 },
]

export const PICKER_SECTIONS: BookGroup[] = BOOK_GROUPS.filter((group) =>
  ['law', 'history', 'poetry', 'prophets', 'gospels', 'acts', 'epistles', 'revelation'].includes(group.id),
)

export function filterBooks(groupId: BookGroupId, allBooks: string[]): string[] {
  const group = BOOK_GROUPS.find((item) => item.id === groupId)
  if (!group) return []
  const start = Math.max(group.start, 0)
  const end = Math.min(group.end, allBooks.length - 1)
  if (start > end || start >= allBooks.length) return []
  return allBooks.slice(start, end + 1)
}

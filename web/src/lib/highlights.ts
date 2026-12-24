import type { HighlightColorName } from './types'

export const HIGHLIGHT_COLORS: HighlightColorName[] = ['yellow', 'green', 'blue', 'pink', 'orange']

export const HIGHLIGHT_FILL: Record<HighlightColorName, string> = {
  yellow: 'rgba(255, 235, 59, 0.33)',
  green: 'rgba(76, 175, 80, 0.30)',
  blue: 'rgba(33, 150, 243, 0.30)',
  pink: 'rgba(233, 30, 99, 0.30)',
  orange: 'rgba(255, 152, 0, 0.33)',
}

export const HIGHLIGHT_SOLID: Record<HighlightColorName, string> = {
  yellow: '#FFEB3B',
  green: '#4CAF50',
  blue: '#2196F3',
  pink: '#E91E63',
  orange: '#FF9800',
}

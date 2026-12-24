export type ShareGradientName = 'navy' | 'sunset' | 'forest' | 'parchment' | 'midnight'
export type ShareFontName = 'georgia' | 'palatino' | 'baskerville' | 'helvetica' | 'avenir'

export const SHARE_GRADIENTS: {
  id: ShareGradientName
  colors: [string, string]
  text: string
  accent: string
}[] = [
  { id: 'navy', colors: ['rgb(13, 26, 77)', 'rgb(38, 64, 140)'], text: '#ffffff', accent: 'rgb(153, 191, 255)' },
  { id: 'sunset', colors: ['rgb(242, 128, 51)', 'rgb(217, 64, 102)'], text: '#ffffff', accent: 'rgb(255, 230, 179)' },
  { id: 'forest', colors: ['rgb(13, 51, 38)', 'rgb(26, 102, 89)'], text: '#ffffff', accent: 'rgb(128, 217, 179)' },
  { id: 'parchment', colors: ['rgb(245, 237, 217)', 'rgb(224, 209, 179)'], text: 'rgb(51, 38, 26)', accent: 'rgb(140, 102, 64)' },
  { id: 'midnight', colors: ['rgb(13, 5, 26)', 'rgb(51, 20, 89)'], text: '#ffffff', accent: 'rgb(179, 140, 242)' },
]

export const SHARE_FONTS: { id: ShareFontName; label: string; family: string; italic: string }[] = [
  { id: 'georgia', label: 'Georgia', family: 'Georgia, "Times New Roman", serif', italic: 'Georgia, "Times New Roman", serif' },
  { id: 'palatino', label: 'Palatino', family: 'Palatino, "Palatino Linotype", "Book Antiqua", serif', italic: 'Palatino, "Palatino Linotype", serif' },
  { id: 'baskerville', label: 'Baskerville', family: 'Baskerville, "Libre Baskerville", Georgia, serif', italic: 'Baskerville, Georgia, serif' },
  { id: 'helvetica', label: 'Helvetica', family: '"Helvetica Neue", Helvetica, Arial, sans-serif', italic: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { id: 'avenir', label: 'Avenir', family: 'Avenir, "Avenir Next", "Segoe UI", sans-serif', italic: 'Avenir, "Avenir Next", "Segoe UI", sans-serif' },
]

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      current = next
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

export function renderShareImage(options: {
  verses: { number: number; text: string }[]
  reference: string
  gradient: ShareGradientName
  font: ShareFontName
  fontSize: number
}): HTMLCanvasElement {
  const size = 1080
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  const gradient = SHARE_GRADIENTS.find((item) => item.id === options.gradient) ?? SHARE_GRADIENTS[0]
  const font = SHARE_FONTS.find((item) => item.id === options.font) ?? SHARE_FONTS[0]
  if (!gradient || !font) throw new Error('Share style missing')

  const fill = ctx.createLinearGradient(0, 0, size, size)
  fill.addColorStop(0, gradient.colors[0])
  fill.addColorStop(1, gradient.colors[1])
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, size, size)

  const verseText =
    options.verses.length === 1
      ? (options.verses[0]?.text ?? '')
      : options.verses.map((verse) => `${verse.number} ${verse.text}`).join(' ')

  ctx.fillStyle = gradient.accent
  ctx.globalAlpha = 0.5
  ctx.font = '700 72px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('\u201C', size / 2, 220)
  ctx.globalAlpha = 1

  ctx.fillStyle = gradient.text
  ctx.font = `${options.fontSize}px ${font.family}`
  const lines = wrapText(ctx, verseText, size - 160)
  const lineHeight = options.fontSize * 1.3
  const blockHeight = lines.length * lineHeight
  let y = (size - blockHeight) / 2
  for (const line of lines) {
    ctx.fillText(line, size / 2, y)
    y += lineHeight
  }

  ctx.fillStyle = gradient.accent
  ctx.globalAlpha = 0.4
  ctx.fillRect(size / 2 - 30, y + 24, 60, 2)
  ctx.globalAlpha = 1

  ctx.fillStyle = gradient.accent
  ctx.font = `italic ${options.fontSize * 0.7}px ${font.italic}`
  ctx.fillText(options.reference, size / 2, y + 72)

  return canvas
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Could not encode PNG'))
    }, 'image/png')
  })
}

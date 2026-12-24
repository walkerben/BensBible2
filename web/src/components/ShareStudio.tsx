import { useEffect, useMemo, useState } from 'react'
import { canvasToPngBlob, renderShareImage, SHARE_FONTS, SHARE_GRADIENTS, type ShareFontName, type ShareGradientName } from '../lib/shareImage'

export function ShareStudio({
  verses,
  reference,
  onClose,
}: {
  verses: { number: number; text: string }[]
  reference: string
  onClose: () => void
}) {
  const [gradient, setGradient] = useState<ShareGradientName>('navy')
  const [font, setFont] = useState<ShareFontName>('georgia')
  const [fontSize, setFontSize] = useState(28)
  const [preview, setPreview] = useState<string>('')

  const canvas = useMemo(
    () => renderShareImage({ verses, reference, gradient, font, fontSize }),
    [verses, reference, gradient, font, fontSize],
  )

  useEffect(() => {
    setPreview(canvas.toDataURL('image/png'))
  }, [canvas])

  async function download() {
    const blob = await canvasToPngBlob(canvas)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'verse-share.png'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function share() {
    const blob = await canvasToPngBlob(canvas)
    const file = new File([blob], 'verse-share.png', { type: 'image/png' })
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: reference })
      return
    }
    await download()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={onClose}>
      <div
        data-testid="share-studio"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="reader-serif text-2xl">Share Verse</h2>
          <button type="button" onClick={onClose}>Cancel</button>
        </div>
        {preview && <img src={preview} alt="Share preview" className="mx-auto mb-4 w-64 rounded-xl shadow" />}
        <div className="mb-4 flex justify-center gap-3">
          {SHARE_GRADIENTS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-label={item.id}
              className={`h-10 w-10 rounded-full border-2 ${gradient === item.id ? 'border-[var(--text)]' : 'border-transparent'}`}
              style={{ background: `linear-gradient(135deg, ${item.colors[0]}, ${item.colors[1]})` }}
              onClick={() => setGradient(item.id)}
            />
          ))}
        </div>
        <div className="mb-4 flex flex-wrap gap-2">
          {SHARE_FONTS.map((item) => (
            <button key={item.id} type="button" className={`chip ${font === item.id ? 'active' : ''}`} onClick={() => setFont(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <label className="mb-4 block text-sm text-[var(--text-muted)]">
          Size {fontSize}
          <input
            type="range"
            min={24}
            max={56}
            step={2}
            value={fontSize}
            onChange={(event) => setFontSize(Number(event.target.value))}
            className="mt-2 w-full"
          />
        </label>
        <div className="flex gap-3">
          <button type="button" className="flex-1 rounded-xl bg-[var(--bg-muted)] py-3" onClick={() => void download()}>
            Download PNG
          </button>
          <button type="button" data-testid="share-image-button" className="flex-1 rounded-xl bg-[var(--accent)] py-3 text-white" onClick={() => void share()}>
            Share
          </button>
        </div>
      </div>
    </div>
  )
}

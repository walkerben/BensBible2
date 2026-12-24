import { useState } from 'react'
import { exportBackup, importBackup, parseBackup } from '../lib/backup'
import { requestNotificationPermission } from '../lib/notifications'
import { useAppState } from '../state/useAppState'

export function SettingsPage() {
  const { settings, setSettings } = useAppState()
  const [message, setMessage] = useState('')

  async function enable(field: 'verseOfTheDayEnabled' | 'memorizeReminderEnabled' | 'readingPlanReminderEnabled', value: boolean) {
    if (value) {
      const granted = await requestNotificationPermission()
      if (!granted) {
        setMessage('Notifications are blocked in this browser. In-app reminders still work while the app is open.')
      }
    }
    setSettings({ ...settings, [field]: value })
  }

  async function downloadBackup() {
    const payload = await exportBackup()
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'bens-bible-backup.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <h1 className="reader-serif mb-4 text-3xl">Settings</h1>
      {message && <p className="mb-4 text-sm text-[var(--text-muted)]">{message}</p>}

      <section className="mb-6 rounded-2xl bg-[var(--bg-elevated)] p-4">
        <h2 className="mb-3 font-semibold">Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {(['system', 'light', 'dark', 'paper'] as const).map((theme) => (
            <button key={theme} type="button" data-testid={`theme-${theme}`} className={`chip ${settings.theme === theme ? 'active' : ''}`} onClick={() => setSettings({ ...settings, theme })}>
              {theme}
            </button>
          ))}
        </div>
      </section>

      <ReminderBlock
        title="Verse of the Day"
        enabled={settings.verseOfTheDayEnabled}
        hour={settings.verseOfTheDayHour}
        minute={settings.verseOfTheDayMinute}
        onToggle={(value) => void enable('verseOfTheDayEnabled', value)}
        onTime={(hour, minute) => setSettings({ ...settings, verseOfTheDayHour: hour, verseOfTheDayMinute: minute })}
      />
      <ReminderBlock
        title="Memorization Reminder"
        enabled={settings.memorizeReminderEnabled}
        hour={settings.memorizeReminderHour}
        minute={settings.memorizeReminderMinute}
        onToggle={(value) => void enable('memorizeReminderEnabled', value)}
        onTime={(hour, minute) => setSettings({ ...settings, memorizeReminderHour: hour, memorizeReminderMinute: minute })}
      />
      <ReminderBlock
        title="Daily Reading Reminder"
        enabled={settings.readingPlanReminderEnabled}
        hour={settings.readingPlanReminderHour}
        minute={settings.readingPlanReminderMinute}
        onToggle={(value) => void enable('readingPlanReminderEnabled', value)}
        onTime={(hour, minute) => setSettings({ ...settings, readingPlanReminderHour: hour, readingPlanReminderMinute: minute })}
      />

      <section className="rounded-2xl bg-[var(--bg-elevated)] p-4">
        <h2 className="mb-3 font-semibold">Backup</h2>
        <div className="flex flex-wrap gap-3">
          <button type="button" data-testid="export-backup" className="rounded-xl bg-[var(--accent)] px-4 py-2 text-white" onClick={() => void downloadBackup()}>
            Export JSON
          </button>
          <label className="rounded-xl bg-[var(--bg-muted)] px-4 py-2">
            Import JSON
            <input
              data-testid="import-backup"
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                void file.text().then((text) => importBackup(parseBackup(text))).then(() => setMessage('Backup imported.'))
              }}
            />
          </label>
        </div>
      </section>
    </div>
  )
}

function ReminderBlock({
  title,
  enabled,
  hour,
  minute,
  onToggle,
  onTime,
}: {
  title: string
  enabled: boolean
  hour: number
  minute: number
  onToggle: (value: boolean) => void
  onTime: (hour: number, minute: number) => void
}) {
  const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
  return (
    <section className="mb-4 rounded-2xl bg-[var(--bg-elevated)] p-4">
      <label className="flex items-center justify-between gap-3">
        <span>{title}</span>
        <input type="checkbox" checked={enabled} onChange={(event) => onToggle(event.target.checked)} />
      </label>
      {enabled && (
        <input
          type="time"
          className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
          value={value}
          onChange={(event) => {
            const [nextHour, nextMinute] = event.target.value.split(':').map(Number)
            onTime(nextHour ?? hour, nextMinute ?? minute)
          }}
        />
      )}
    </section>
  )
}

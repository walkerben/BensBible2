import type { AppSettings } from './types'
import { todaysVerse } from './votd'

const timers: number[] = []

function clearTimers(): void {
  while (timers.length > 0) {
    const id = timers.pop()
    if (id !== undefined) window.clearTimeout(id)
  }
}

function msUntil(hour: number, minute: number): number {
  const now = new Date()
  const next = new Date()
  next.setHours(hour, minute, 0, 0)
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1)
  return next.getTime() - now.getTime()
}

async function show(title: string, body: string, tag: string): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration) {
    await registration.showNotification(title, { body, tag })
    return
  }
  new Notification(title, { body, tag })
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  if (Notification.permission === 'granted') return true
  const result = await Notification.requestPermission()
  return result === 'granted'
}

export function scheduleReminders(
  settings: AppSettings,
  dueCount: number,
  hasActivePlan: boolean,
): void {
  clearTimers()
  if (settings.verseOfTheDayEnabled) {
    const wait = msUntil(settings.verseOfTheDayHour, settings.verseOfTheDayMinute)
    timers.push(
      window.setTimeout(() => {
        const verse = todaysVerse()
        void show(
          'Verse of the Day',
          `${verse.bookName} ${verse.chapter}:${verse.verse} — ${verse.text}`,
          'verse_of_the_day',
        )
        scheduleReminders(settings, dueCount, hasActivePlan)
      }, wait),
    )
  }
  if (settings.memorizeReminderEnabled && dueCount > 0) {
    const wait = msUntil(settings.memorizeReminderHour, settings.memorizeReminderMinute)
    timers.push(
      window.setTimeout(() => {
        const body =
          dueCount === 1
            ? 'You have 1 verse due for memorization review.'
            : `You have ${dueCount} verses due for memorization review.`
        void show('Time to Review!', body, 'memorize_reminder')
        scheduleReminders(settings, dueCount, hasActivePlan)
      }, wait),
    )
  }
  if (settings.readingPlanReminderEnabled && hasActivePlan) {
    const wait = msUntil(settings.readingPlanReminderHour, settings.readingPlanReminderMinute)
    timers.push(
      window.setTimeout(() => {
        void show(
          'Time for Your Daily Reading',
          'Your reading plan is waiting. Keep up the great work!',
          'reading_plan_reminder',
        )
        scheduleReminders(settings, dueCount, hasActivePlan)
      }, wait),
    )
  }
}

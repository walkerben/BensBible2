import { db } from './db'
import { loadLastLocation, loadSettings, saveLastLocation, saveSettings } from './settings'
import type { BackupPayload } from './types'

export async function exportBackup(): Promise<BackupPayload> {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    annotations: await db.annotations.toArray(),
    presentations: await db.presentations.toArray(),
    slides: await db.slides.toArray(),
    memorizedVerses: await db.memorizedVerses.toArray(),
    reviewLogs: await db.reviewLogs.toArray(),
    readingPlanProgress: await db.readingPlanProgress.toArray(),
    settings: loadSettings(),
    lastLocation: loadLastLocation(),
  }
}

export function parseBackup(raw: string): BackupPayload {
  const parsed = JSON.parse(raw) as BackupPayload
  if (parsed.version !== 1) {
    throw new Error('Unsupported backup version')
  }
  if (!Array.isArray(parsed.annotations) || !Array.isArray(parsed.presentations)) {
    throw new Error('Backup file is missing required collections')
  }
  return parsed
}

export async function importBackup(payload: BackupPayload): Promise<void> {
  await db.transaction(
    'rw',
    [db.annotations, db.presentations, db.slides, db.memorizedVerses, db.reviewLogs, db.readingPlanProgress],
    async () => {
      await Promise.all([
        db.annotations.clear(),
        db.presentations.clear(),
        db.slides.clear(),
        db.memorizedVerses.clear(),
        db.reviewLogs.clear(),
        db.readingPlanProgress.clear(),
      ])
      await db.annotations.bulkPut(payload.annotations)
      await db.presentations.bulkPut(payload.presentations)
      await db.slides.bulkPut(payload.slides)
      await db.memorizedVerses.bulkPut(payload.memorizedVerses)
      await db.reviewLogs.bulkPut(payload.reviewLogs)
      await db.readingPlanProgress.bulkPut(payload.readingPlanProgress)
    },
  )
  saveSettings(payload.settings)
  if (payload.lastLocation) saveLastLocation(payload.lastLocation)
}

export interface SM2Result {
  repetitions: number
  easeFactor: number
  intervalDays: number
  nextReviewDate: number
}

export function processSm2(
  quality: number,
  repetitions: number,
  easeFactor: number,
  intervalDays: number,
  now: Date = new Date(),
): SM2Result {
  let newRepetitions = repetitions
  let newEaseFactor = easeFactor
  let newInterval: number

  if (quality >= 3) {
    newRepetitions += 1
    if (newRepetitions === 1) {
      newInterval = 1
    } else if (newRepetitions === 2) {
      newInterval = 6
    } else {
      newInterval = Math.round(intervalDays * newEaseFactor)
    }
    const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
    newEaseFactor = Math.max(1.3, newEaseFactor + delta)
  } else {
    newRepetitions = 0
    newInterval = 1
  }

  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() + newInterval)

  return {
    repetitions: newRepetitions,
    easeFactor: newEaseFactor,
    intervalDays: newInterval,
    nextReviewDate: start.getTime(),
  }
}

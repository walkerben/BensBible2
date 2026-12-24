import { mkdirSync } from 'node:fs'
import { test } from '@playwright/test'

const out = '/opt/cursor/artifacts'

test('capture major screens', async ({ page }, testInfo) => {
  mkdirSync(out, { recursive: true })
  const suffix = testInfo.project.name

  await page.goto('/#/read/Genesis/1')
  await page.getByTestId('verse-1').waitFor()
  await page.screenshot({ path: `${out}/reader_light_${suffix}.png` })

  await page.getByTestId('aa-button').click()
  await page.getByRole('button', { name: 'dark' }).click()
  await page.screenshot({ path: `${out}/reader_dark_${suffix}.png` })
  await page.getByRole('button', { name: 'paper' }).click()
  await page.screenshot({ path: `${out}/reader_paper_${suffix}.png` })
  await page.getByRole('button', { name: 'light' }).click()

  await page.getByTestId('open-picker').click()
  await page.screenshot({ path: `${out}/book_picker_${suffix}.png` })
  await page.getByRole('button', { name: 'Cancel' }).click()

  await page.getByTestId('verse-1').click()
  await page.getByTestId('verse-2').click()
  await page.screenshot({ path: `${out}/verse_selection_${suffix}.png` })
  await page.getByTestId('action-highlight').click()
  await page.getByTestId('highlight-green').click()
  await page.getByTestId('verse-1').click()
  await page.getByTestId('action-note').click()
  await page.getByTestId('note-editor').fill('In the beginning')
  await page.getByTestId('save-note').click()
  await page.screenshot({ path: `${out}/highlights_notes_${suffix}.png` })

  await page.getByTestId('verse-1').click()
  await page.getByTestId('action-share').click()
  await page.getByTestId('share-studio').waitFor()
  await page.screenshot({ path: `${out}/share_studio_${suffix}.png` })
  await page.getByRole('button', { name: 'Cancel' }).click()

  if (suffix === 'desktop') {
    await page.getByTestId('nav-search').click()
  } else {
    await page.getByTestId('mobile-nav-search').click()
  }
  await page.getByTestId('search-input').fill('John 3:16')
  await page.getByTestId('search-jump').waitFor()
  await page.screenshot({ path: `${out}/search_${suffix}.png`, fullPage: true })

  if (suffix === 'desktop') {
    await page.getByTestId('nav-bookmarks').click()
  } else {
    await page.getByTestId('mobile-nav-bookmarks').click()
  }
  await page.screenshot({ path: `${out}/bookmarks_${suffix}.png`, fullPage: true })

  if (suffix === 'desktop') {
    await page.getByTestId('nav-notes').click()
  } else {
    await page.getByTestId('mobile-nav-notes').click()
  }
  await page.screenshot({ path: `${out}/notes_${suffix}.png`, fullPage: true })

  if (suffix === 'desktop') {
    await page.getByTestId('nav-present').click()
  } else {
    await page.getByTestId('mobile-nav-more').click()
    await page.getByRole('button', { name: 'Present' }).click()
  }
  await page.screenshot({ path: `${out}/presentations_${suffix}.png`, fullPage: true })
  await page.getByText('Roman Road').click()
  await page.getByTestId('start-slideshow').click()
  await page.getByTestId('slideshow').waitFor()
  await page.screenshot({ path: `${out}/slideshow_${suffix}.png` })
  await page.getByRole('button', { name: 'Done' }).click()

  if (suffix === 'desktop') {
    await page.getByTestId('nav-memorize').click()
  } else {
    await page.getByTestId('mobile-nav-more').click()
    await page.getByRole('button', { name: 'Memorize' }).click()
  }
  await page.screenshot({ path: `${out}/memorize_${suffix}.png`, fullPage: true })
  await page.getByTestId('start-practice').click()
  await page.locator('[data-testid^="exercise-"]').waitFor()
  await page.screenshot({ path: `${out}/memorize_practice_${suffix}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Close' }).click()

  if (suffix === 'desktop') {
    await page.getByTestId('nav-plans').click()
  } else {
    await page.getByTestId('mobile-nav-more').click()
    await page.getByRole('button', { name: 'Reading Plans' }).click()
  }
  await page.screenshot({ path: `${out}/reading_plans_${suffix}.png`, fullPage: true })
  await page.getByTestId('plan-psalms-30').click()
  await page.getByTestId('start-plan').click()
  await page.getByTestId('continue-reading').waitFor()
  await page.getByTestId('continue-reading').click()
  await page.getByRole('heading', { name: 'Day 1' }).waitFor()
  await page.screenshot({ path: `${out}/reading_day_${suffix}.png`, fullPage: true })

  if (suffix === 'desktop') {
    await page.getByTestId('nav-settings').click()
  } else {
    await page.getByTestId('mobile-nav-more').click()
    await page.getByRole('button', { name: 'Settings' }).click()
  }
  await page.screenshot({ path: `${out}/settings_${suffix}.png`, fullPage: true })
})

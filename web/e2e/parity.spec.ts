import { expect, test, type Page } from '@playwright/test'

function attachConsoleGuard(page: Page) {
  const problems: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      problems.push(`${msg.type()}: ${msg.text()}`)
    }
  })
  page.on('pageerror', (error) => {
    problems.push(`pageerror: ${error.message}`)
  })
  return problems
}

async function openApp(page: Page) {
  await page.goto('/#/read/Genesis/1')
  await expect(page.getByTestId('verse-1')).toBeVisible({ timeout: 20_000 })
}

test.describe('Ben Bible web parity', () => {
  test('reader, picker, search, annotations, share, present, memorize, plans, settings', async ({ page }, testInfo) => {
    const problems = attachConsoleGuard(page)
    await openApp(page)

    await expect(page.getByTestId('verse-1')).toContainText('In the beginning God created the heaven and the earth.')

    await page.getByTestId('open-picker').click()
    await expect(page.getByTestId('book-picker')).toBeVisible()
    await page.getByRole('button', { name: 'John', exact: true }).click()
    await page.getByTestId('chapter-3').click()
    await expect(page.getByTestId('verse-16')).toContainText('For God so loved the world')

    await page.getByTestId('verse-16').click()
    await expect(page.getByTestId('verse-action-bar')).toBeVisible()
    await page.getByTestId('action-highlight').click()
    await page.getByTestId('highlight-yellow').click()
    await page.getByTestId('verse-16').click()
    await page.getByTestId('action-note').click()
    await page.getByTestId('note-editor').fill('A treasured verse')
    await page.getByTestId('save-note').click()
    await page.getByTestId('verse-16').click()
    await page.getByTestId('action-bookmark').click()
    await page.getByTestId('verse-16').click()
    await page.getByTestId('action-copy').click()
    await expect(page.getByTestId('verse-action-bar')).toBeVisible()
    await page.getByTestId('action-share').click()
    await expect(page.getByTestId('share-studio')).toBeVisible()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await page.getByRole('button', { name: 'Deselect' }).click()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-search').click()
    } else {
      await page.getByTestId('mobile-nav-search').click()
    }
    await page.getByTestId('search-input').fill('John 3:16')
    await expect(page.getByTestId('search-jump')).toBeVisible()
    await page.getByTestId('search-input').fill('Psalm 23')
    await expect(page.getByTestId('search-jump')).toContainText('Psalms 23')
    await page.getByTestId('search-input').fill('lovingkindness')
    await expect(page.getByText('lovingkindness').first()).toBeVisible({ timeout: 15_000 })

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-bookmarks').click()
    } else {
      await page.getByTestId('mobile-nav-bookmarks').click()
    }
    await expect(page.getByText('John 3:16')).toBeVisible()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-notes').click()
    } else {
      await page.getByTestId('mobile-nav-notes').click()
    }
    await expect(page.getByText('A treasured verse')).toBeVisible()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-present').click()
    } else {
      await page.getByTestId('mobile-nav-more').click()
      await page.getByRole('button', { name: 'Present' }).click()
    }
    await expect(page.getByText('Roman Road')).toBeVisible()
    await page.getByText('Roman Road').click()
    await page.getByTestId('start-slideshow').click()
    await expect(page.getByTestId('slideshow')).toBeVisible()
    await page.getByRole('button', { name: 'Done' }).click()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-memorize').click()
    } else {
      await page.getByTestId('mobile-nav-more').click()
      await page.getByRole('button', { name: 'Memorize' }).click()
    }
    await expect(page.getByText('John 3:16')).toBeVisible()
    await page.getByTestId('start-practice').click()
    await expect(page.locator('[data-testid^="exercise-"]')).toBeVisible()
    await page.getByRole('button', { name: 'Close' }).click()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-plans').click()
    } else {
      await page.getByTestId('mobile-nav-more').click()
      await page.getByRole('button', { name: 'Reading Plans' }).click()
    }
    await page.getByTestId('plan-psalms-30').click()
    await page.getByTestId('start-plan').click()
    await expect(page.getByTestId('continue-reading')).toBeVisible()
    await page.getByTestId('continue-reading').click()
    await expect(page.getByRole('heading', { name: 'Day 1' })).toBeVisible()
    await page.getByTestId('mark-complete').click()

    if (testInfo.project.name === 'desktop') {
      await page.getByTestId('nav-settings').click()
    } else {
      await page.getByTestId('mobile-nav-more').click()
      await page.getByRole('button', { name: 'Settings' }).click()
    }
    await page.getByTestId('theme-dark').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByTestId('theme-paper').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'paper')
    await page.getByTestId('theme-light').click()
    await expect(page.getByTestId('export-backup')).toBeVisible()

    expect(problems, problems.join('\n')).toEqual([])
  })
})

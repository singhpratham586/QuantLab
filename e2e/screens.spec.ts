import { test, expect } from '@playwright/test'
import { pages } from '../ui/navigation'
for (const width of [1440, 390])
  test('workspace at ' + width, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 })
    await page.goto('/')
    await expect(page.locator('.clock')).toHaveText(/\d\d:\d\d/)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: info.outputPath('overview.png'), fullPage: true })
    for (const name of pages) {
      if (width < 991) await page.getByLabel('Toggle sidebar').click()
      await page.locator('nav').getByText(name, { exact: true }).click()
      await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        name,
      ).toBeLessThanOrEqual(width)
    }
    expect(errors).toEqual([])
  })

import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.clock')).toHaveText(/\d\d:\d\d/)
})
test('run a simulation and reproduce its report after reload', async ({ page }) => {
  await page.getByText('New backtest').click()
  await page.getByLabel('Delay (bars)').fill('0')
  await page.getByText('Run backtest').click()
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
  await page.getByLabel('Delay (bars)').fill('1')
  await page.getByLabel('Initial capital ($)').fill('23456')
  await page.getByText('Run backtest').click()
  await expect(page.getByText('MA Crossover · SPY')).toBeVisible()
  await page.reload()
  await expect(page.getByText(/\$23,456.00 · 95%/)).toBeVisible()
  await page.locator('nav').getByText('Reports').click()
  const wait = page.waitForEvent('download')
  await page.getByText('Export JSON').click()
  const file = await wait
  const report = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(report.c.capital).toBe(23456)
  expect(report.equity.at(-1)).toBe(report.history.at(-1).equity)
  expect(report.fills.length).toBeGreaterThan(0)
})
test('import CSV then run it', async ({ page }) => {
  await page.locator('nav').getByText('Market Explorer').click()
  await page.getByText('Import CSV').click()
  await page.getByLabel('Symbol', { exact: true }).fill('TEST')
  await page
    .getByLabel('CSV file')
    .setInputFiles({
      name: 'test.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'date,open,high,low,close,volume\n2025-01-02,2,3,2,3,20\n2025-01-03,4,5,4,5,30\n2025-01-06,6,7,6,7,10',
      ),
    })
  await page.getByText('Validate & import').click()
  await page.getByText('Backtest TEST').click()
  await page.getByRole('combobox', { name: 'Strategy' }).selectOption('Buy & Hold')
  await page.getByText('Run backtest').click()
  await expect(page.getByText('Buy & Hold · TEST')).toBeVisible()
  await page.locator('nav').getByText('Pipeline').click()
  await page.getByText('Risk analysis', { exact: true }).click()
  await expect(page.getByText('Performance analytics')).toBeVisible()
})
test('paper account rejects uncovered sells and executes a buy', async ({ page }) => {
  await page.locator('nav').getByText('Paper Trading').click()
  await page.getByText('Sell', { exact: true }).click()
  await page.getByText('Sell next open').click()
  await expect(page.getByText(/Rejected · Insufficient holdings/)).toBeVisible()
  await page.getByText('Buy', { exact: true }).click()
  await page.getByText('Buy next open').click()
  await expect(page.getByText(/Filled at the next simulated open/)).toBeVisible()
})

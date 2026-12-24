import { test, expect } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import { API, get, signIn } from './helpers'
import type { Row } from './helpers'

const run = Date.now().toString(36)
const title = `E2E reports ${run} with a rather long title that has to wrap on a phone`
const barcode = `PWR-${run}`

async function addMaster(request: APIRequestContext, path: string, key: string, data: Row) {
    const response = await request.post(`${API}/master/${path}`, {
        data: { id: 0, vAction: 'ADD', ...data },
    })
    expect(response.ok()).toBeTruthy()
    const name = Object.values(data)[0]
    const rows = await get(request, `master/${path}`)
    return rows.find((row) => Object.values(row).includes(name))![key]
}

async function create(request: APIRequestContext, path: string, data: object) {
    const response = await request.post(`${API}/${path}`, { data })
    expect(response.ok()).toBeTruthy()
    return (await response.json()) as number
}

// One loan made now, so that the lists and charts have something to show.
test.beforeAll(async ({ request }) => {
    const primaryLanguageId = await addMaster(request, 'languages', 'languageId', { language: `Lang R ${run}` })
    const bookTypeId = await addMaster(request, 'book-types', 'bookTypeId', { bookType: `Type R ${run}` })
    const deweyId = await addMaster(request, 'dewey-classes', 'deweyId', { deweyNumber: `R-${run}`, deweyCaption: `Caption R ${run}` })
    const publisherId = await addMaster(request, 'publishers', 'publisherId', { publisherName: `Publisher R ${run}` })
    const statuses = await get(request, 'master/book-statuses')
    const bookStatusId = statuses.find((s) => s.bookStatus === 'Available')!.bookStatusId
    const memberStatuses = await get(request, 'master/member-statuses')
    const memberStatusId = memberStatuses.find((s) => s.status === 'Active')!.memberStatusId

    const bookId = await create(request, 'books', {
        title, primaryLanguageId, bookTypeId, deweyId, publisherId, authorIds: [], genreIds: [],
    })
    const entranceId = await create(request, 'members', { firstName: 'Reader', lastName: run, memberStatusId })
    await create(request, 'book-copies', { bookId, barcode, bookStatusId, condition: 'Good' })
    await create(request, 'loans', { entranceId, barcode })
})

// The charts animate in; a screenshot taken at once shows them half drawn.
const chartsDrawn = (page: Page) => page.waitForTimeout(2000)

const fitsTheScreen =(page: Page) =>
    expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth))
        .toBeLessThanOrEqual(0)

test('the dashboard shows the figures from the API', async ({ page, request }) => {
    const summary = await get<Record<string, number>>(request, 'dashboard/stats')
    const insights = await get<{ source: string; items: string[] }>(request, 'dashboard/insights')
    await signIn(page)
    await page.goto('/dashboard')

    const stat = (name: string) => page.getByTestId(`stat-${name}`)
    await expect(stat('Total Books')).toContainText(summary.totalBooks.toLocaleString('en-US'))
    await expect(stat('Active Members')).toContainText(`of ${summary.totalMembers.toLocaleString('en-US')} members`)
    await expect(stat('Active Loans')).toContainText(`${summary.overdueLoans} overdue`)
    await expect(stat('Pending Fines')).toContainText(`${summary.pendingFineCount} unpaid`)

    await expect(page.getByTestId('recent-loans')).toContainText(`Reader ${run}`)
    await expect(page.getByTestId('insight-source'))
        .toHaveText(insights.source === 'ai' ? 'AI-generated' : 'Built-in rules')
    await expect(page.getByTestId('insights').getByRole('listitem').first()).toHaveText(insights.items[0])
    const activity = page.getByTestId('loan-activity')
    await expect(activity.locator('.apexcharts-canvas')).toBeVisible()
    await expect(activity).toContainText('Loans Issued')
    await expect(activity).toContainText('Returns')
    await chartsDrawn(page)
    await page.screenshot({ path: '../qa/screens/S6/dashboard.png', fullPage: true })
})

test('the reports page shows the figures and charts', async ({ page, request }) => {
    const summary = await get<Record<string, number>>(request, 'dashboard/stats')
    const types = await get(request, 'reports/books-by-type')
    expect(types.some((t) => t.bookType === `Type R ${run}`)).toBeTruthy()
    expect((await get(request, 'reports/monthly')).length).toBe(6)

    await signIn(page)
    await page.goto('/reports')

    await expect(page.getByTestId('kpi-Loans This Month')).toContainText(String(summary.loansThisMonth))
    await expect(page.getByTestId('kpi-Books Currently Issued')).toContainText(`of ${summary.totalCopies} total copies`)
    await expect(page.getByText(`Type R ${run}`).first()).toBeVisible()
    // Loans, book types and top books have data; fines may or may not.
    await expect.poll(() => page.locator('.apexcharts-canvas').count()).toBeGreaterThanOrEqual(3)
    await expect(page.getByText('mock data')).toHaveCount(0)
    await chartsDrawn(page)
    await page.screenshot({ path: '../qa/screens/S6/reports.png', fullPage: true })
})

test('both pages fit a 360px screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await signIn(page)

    await page.goto('/dashboard')
    await expect(page.getByTestId('recent-loans')).toContainText(`Reader ${run}`)
    await expect(page.getByTestId('insight-source')).toBeVisible()
    await expect(page.getByTestId('loan-activity').locator('.apexcharts-canvas')).toBeVisible()
    await chartsDrawn(page)
    await fitsTheScreen(page)
    await page.screenshot({ path: '../qa/screens/S6/dashboard-360.png', fullPage: true })

    await page.goto('/reports')
    await expect.poll(() => page.locator('.apexcharts-canvas').count()).toBeGreaterThanOrEqual(3)
    await fitsTheScreen(page)
    await chartsDrawn(page)
    await page.screenshot({ path: '../qa/screens/S6/reports-360.png', fullPage: true })
})

test('an empty library says so', async ({ page }) => {
    const zeros = {
        totalBooks: 0, totalCopies: 0, issuedCopies: 0, totalMembers: 0, activeMembers: 0, activeLoans: 0,
        overdueLoans: 0, pendingFineAmount: 0, pendingFineCount: 0, loansThisMonth: 0, loansLastMonth: 0,
        finesCollectedThisMonth: 0, finesCollectedLastMonth: 0,
    }
    await page.route(`${API}/dashboard/stats`, (route) => route.fulfill({ json: zeros }))
    await page.route(`${API}/dashboard/recent-loans`, (route) => route.fulfill({ json: [] }))
    await page.route(`${API}/dashboard/overdue`, (route) => route.fulfill({ json: [] }))
    await page.route(`${API}/reports/*`, (route) => route.fulfill({ json: [] }))
    await signIn(page)

    await page.goto('/dashboard')
    await expect(page.getByText('No loans yet.')).toBeVisible()
    await expect(page.getByText('Nothing is overdue.')).toBeVisible()
    await expect(page.getByTestId('loan-activity')).toContainText('No loans in the last 6 months.')

    await page.goto('/reports')
    await expect(page.getByTestId('kpi-Overdue Rate')).toContainText('0%')
    await expect(page.getByText('No loans in the last 6 months.').first()).toBeVisible()
    await expect(page.getByText('No fines in the last 6 months.')).toBeVisible()
    await expect(page.getByText('No books in the catalogue yet.')).toBeVisible()
})

test('a failing API is reported, not shown as zeros', async ({ page }) => {
    await page.route(/\/api\/(dashboard|reports)\//, (route) => route.fulfill({ status: 500, json: {} }))
    await signIn(page)

    await page.goto('/dashboard')
    await expect(page.getByText('Could not load the library figures.')).toBeVisible()
    await expect(page.getByText('Could not load the insights.')).toBeVisible()
    await expect(page.getByText('Could not load the recent loans.')).toBeVisible()
    await expect(page.getByText('Could not load the overdue loans.')).toBeVisible()
    await expect(page.getByText('Could not load the monthly loans.')).toBeVisible()

    await page.goto('/reports')
    await expect(page.getByText('Could not load the summary figures.')).toBeVisible()
    await expect(page.getByText('Could not load the book types.')).toBeVisible()
})

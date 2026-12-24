import { test, expect } from '@playwright/test'
import { API, choose, get, signIn } from './helpers'

const run = Date.now().toString(36)

type ClosedDay = { closeDayId: number; reason: string | null; recurrenceDay: number | null }
type LoanSettings = Record<'loanPeriodDays' | 'maxBooks' | 'fineRatePerDay' | 'maxRenewals', number>

// The tests share lms_dev with the librarian, so they put back what they change.
let original: LoanSettings
// A weekly day taken off to make room for the test's own, put back afterwards.
let borrowed: ClosedDay | undefined

test.beforeAll(async ({ request }) => {
    original = await get<LoanSettings>(request, 'settings/loan')
})

test.afterAll(async ({ request }) => {
    await request.put(`${API}/settings/loan`, { data: original })
    for (const day of await get<ClosedDay[]>(request, 'settings/closed-days')) {
        if (day.reason?.includes(run)) await request.delete(`${API}/settings/closed-days/${day.closeDayId}`)
    }
    if (borrowed) {
        const restored = await request.post(`${API}/settings/closed-days`, {
            data: { isRecurring: true, recurrenceDay: borrowed.recurrenceDay, reason: borrowed.reason ?? undefined },
        })
        expect(restored.ok()).toBeTruthy()
    }
})

test('loan rules are saved and read back', async ({ page, request }) => {
    await signIn(page)
    await page.goto('/settings')
    const period = page.getByRole('spinbutton', { name: 'Default loan period' })
    await expect(period).toHaveValue(String(original.loanPeriodDays))

    await period.fill('0')
    await page.getByRole('button', { name: 'Save Settings' }).click()
    await expect(page.getByText('Enter a whole number from 1 to 365')).toBeVisible()

    await period.fill('21')
    await page.getByRole('spinbutton', { name: 'Max books allowed' }).fill('5')
    await page.getByRole('spinbutton', { name: 'Fine rate per day' }).fill('12.5')
    await page.getByRole('spinbutton', { name: 'Maximum renewals' }).fill('1')
    await page.getByRole('button', { name: 'Save Settings' }).click()
    await expect(page.getByText('Loan settings saved.')).toBeVisible()

    expect(await get<LoanSettings>(request, 'settings/loan'))
        .toEqual({ loanPeriodDays: 21, maxBooks: 5, fineRatePerDay: 12.5, maxRenewals: 1 })
    await page.reload()
    await expect(period).toHaveValue('21')
    await expect(page.getByRole('spinbutton', { name: 'Fine rate per day' })).toHaveValue('12.5')

    // The Master Data tab shows the same rules.
    await page.goto('/master-data')
    await expect(page.getByRole('spinbutton', { name: 'Default loan period' })).toHaveValue('21')
})

test('a closed date and a weekly closed day can be added, edited and removed', async ({ page, request }) => {
    // A day left over from an interrupted run would make the date or weekday a duplicate.
    const date = `2${100 + Math.floor(Math.random() * 800)}-03-14`
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const weeklyDays = (await get<ClosedDay[]>(request, 'settings/closed-days'))
        .filter((d) => d.recurrenceDay != null)
    // One weekday must stay open, so with six closed there is no room for another.
    if (weeklyDays.length >= 6) {
        const removed = await request.delete(`${API}/settings/closed-days/${weeklyDays[0].closeDayId}`)
        expect(removed.ok()).toBeTruthy()
        borrowed = weeklyDays[0]
    }
    const used = weeklyDays.filter((d) => d !== borrowed).map((d) => d.recurrenceDay)
    const weekday = weekdays.find((_, index) => !used.includes(index))!

    await signIn(page)
    await page.goto('/settings')
    const dialog = page.getByRole('dialog')
    const holiday = page.getByRole('row').filter({ hasText: `Holiday ${run}` })
    const weekly = page.getByRole('row').filter({ hasText: `Weekly ${run}` })

    await page.getByRole('button', { name: 'Add Closed Day' }).click()
    await dialog.getByLabel('Date', { exact: true }).fill(date)
    await dialog.getByLabel('Reason').fill(`Holiday ${run}`)
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(holiday).toContainText(date)

    await page.getByRole('button', { name: 'Add Closed Day' }).click()
    await choose(page, 'Repeats', 'Every week')
    await choose(page, 'Weekday', weekday)
    await dialog.getByLabel('Reason').fill(`Weekly ${run}`)
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()
    await expect(weekly).toContainText(`Every ${weekday}`)

    await holiday.getByRole('button', { name: /^Edit / }).click()
    await dialog.getByLabel('Reason').fill(`Holiday ${run} moved`)
    await dialog.getByRole('button', { name: 'Update', exact: true }).click()
    await expect(holiday).toContainText('moved')

    for (const row of [holiday, weekly]) {
        await row.getByRole('button', { name: /^Remove / }).click()
        await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
        await expect(row).toHaveCount(0)
    }
})

test('the settings page shows no hardcoded database details', async ({ page }) => {
    await signIn(page)
    await page.goto('/settings')
    await expect(page.getByTestId('database-status')).toHaveText('Connected')
    await expect(page.getByText('DB Name')).toHaveCount(0)
    // Nothing may claim to save what the API cannot store yet.
    await expect(page.getByRole('button', { name: /Profile|Password|Preferences/ })).toHaveCount(0)
})

test('the settings API refuses bad values', async ({ request }) => {
    const rules = await request.put(`${API}/settings/loan`, { data: { loanPeriodDays: 14 } })
    expect(rules.status()).toBe(400)
    expect(await rules.text()).toContain('FineRatePerDay')

    const day = await request.post(`${API}/settings/closed-days`, { data: { isRecurring: true, recurrenceDay: 9 } })
    expect(day.status()).toBe(400)

    expect((await request.get(`${API}/settings/closed-days/1`)).status()).toBe(404)
    expect((await request.delete(`${API}/settings/closed-days/1`)).status()).toBe(400)
})

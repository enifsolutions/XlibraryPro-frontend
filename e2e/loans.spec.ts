import { expect } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import { API, get, signIn, test } from './helpers'
import type { Row } from './helpers'

const run = Date.now().toString(36)
const title = `E2E loans ${run}`
const barcode = `PWL-${run}`
const second = `PWL2-${run}`
let memberId = 0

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

// A batch of one book, so that the limit can be reached without touching the shared loan rules.
test.beforeAll(async ({ request }) => {
    const primaryLanguageId = await addMaster(request, 'languages', 'languageId', { language: `Lang L ${run}` })
    const bookTypeId = await addMaster(request, 'book-types', 'bookTypeId', { bookType: `Type L ${run}` })
    const deweyId = await addMaster(request, 'dewey-classes', 'deweyId', { deweyNumber: `L-${run}`, deweyCaption: `Caption L ${run}` })
    const publisherId = await addMaster(request, 'publishers', 'publisherId', { publisherName: `Publisher L ${run}` })
    const colourCodeId = await addMaster(request, 'colour-codes', 'colourCodeId', { colour: `Colour L ${run}`, rotationalOrder: 1 })
    const studentBatchId = await addMaster(request, 'student-batches', 'studentBatchId', {
        batchName: `Batch L ${run}`, schoolYear: 2026, colourCodeId, maxBooksAllowed: 1,
    })
    const statuses = await get(request, 'master/book-statuses')
    const bookStatusId = statuses.find((s) => s.bookStatus === 'Available')!.bookStatusId
    const memberStatuses = await get(request, 'master/member-statuses')
    const memberStatusId = memberStatuses.find((s) => s.status === 'Active')!.memberStatusId

    const bookId = await create(request, 'books', {
        title, primaryLanguageId, bookTypeId, deweyId, publisherId, authorIds: [], genreIds: [],
    })
    for (const code of [barcode, second]) {
        await create(request, 'book-copies', { bookId, barcode: code, bookStatusId, condition: 'Good' })
    }
    memberId = await create(request, 'members', {
        firstName: 'Borrower', lastName: run, memberStatusId, studentBatchId,
    })
})

test('issue, renew and return a book', async ({ page, request }) => {
    const due = (await get<{ dueDate: string }>(request, 'loans/due-date')).dueDate
    await signIn(page)

    await test.step('issue', async () => {
        await page.goto('/loans/issue')
        const issueButton = page.getByRole('button', { name: 'Issue Loan' })
        await expect(issueButton).toBeDisabled()

        await page.getByRole('textbox', { name: 'Membership ID' }).fill(String(memberId))
        await page.getByRole('button', { name: 'Find' }).click()
        await expect(page.getByTestId('member-card')).toContainText(`Borrower ${run}`)
        await expect(page.getByTestId('member-card')).toContainText('0/1')

        await page.getByRole('textbox', { name: 'Book barcode' }).fill(barcode)
        await page.getByRole('button', { name: 'Look up' }).click()
        await expect(page.getByTestId('copy-card')).toContainText(title)
        await expect(page.getByRole('textbox', { name: 'Due date' })).toHaveValue(due)

        await issueButton.click()
        await page.waitForURL('**/loans')
    })

    const row = page.getByRole('row').filter({ hasText: barcode })

    await test.step('listed, and a renewal on the same day is refused', async () => {
        await page.getByRole('textbox', { name: 'Search loans' }).fill(run)
        await expect(row).toContainText('Active')
        await expect(row).toContainText(due)
        await page.getByRole('button', { name: `Renew ${barcode}` }).click()
        await expect(page.getByText('Renewing today would not move the due date')).toBeVisible()
    })

    await test.step('the member is at the limit', async () => {
        await page.goto('/loans/issue')
        await page.getByRole('textbox', { name: 'Membership ID' }).fill(String(memberId))
        await page.getByRole('button', { name: 'Find' }).click()
        await expect(page.getByTestId('member-card')).toContainText('maximum book limit')

        const refused = await request.post(`${API}/loans`, { data: { entranceId: memberId, barcode: second } })
        expect(refused.status()).toBe(400)
        expect(await refused.text()).toContain('most books')
    })

    await test.step('return', async () => {
        await page.goto('/loans')
        await page.getByRole('textbox', { name: 'Search loans' }).fill(run)
        await page.getByRole('button', { name: `Return ${barcode}` }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Confirm Return' }).click()
        await expect(row).toContainText('Returned')
        await expect(page.getByRole('button', { name: `Return ${barcode}` })).toHaveCount(0)
    })

    await test.step('return by scanning', async () => {
        await create(request, 'loans', { entranceId: memberId, barcode: second })
        await page.getByRole('textbox', { name: 'Return barcode' }).fill(second)
        await page.getByRole('button', { name: 'Return', exact: true }).click()
        await expect(page.getByText(`${title} was returned by Borrower ${run}.`)).toBeVisible()
        const copy = await get<{ bookStatus: string; hasOpenLoan: boolean }>(
            request, `book-copies/barcode?barcode=${second}`)
        expect(copy).toMatchObject({ bookStatus: 'Available', hasOpenLoan: false })
    })
})

// On the day of issue a renewal cannot move the date, so the loan is issued under a
// one-day period and renewed under a longer one. The shared rules are put back.
test('renew a loan', async ({ page, request }) => {
    const rules = await get<Record<string, number>>(request, 'settings/loan')
    const setRules = async (data: Record<string, number>) => {
        expect((await request.put(`${API}/settings/loan`, { data })).ok()).toBeTruthy()
    }
    try {
        await setRules({ ...rules, loanPeriodDays: 1, maxRenewals: 1 })
        const loanId = await create(request, 'loans', { entranceId: memberId, barcode })
        const before = (await get<{ dueDate: string }>(request, `loans/${loanId}`)).dueDate
        await setRules({ ...rules, loanPeriodDays: 30, maxRenewals: 1 })
        const after = (await get<{ dueDate: string }>(request, 'loans/due-date')).dueDate
        expect(after > before).toBeTruthy()

        await signIn(page)
        await page.goto('/loans')
        await page.getByRole('textbox', { name: 'Search loans' }).fill(run)
        const row = page.getByRole('row').filter({ hasText: barcode }).filter({ hasText: 'Active' })
        await expect(row).toContainText(before)
        await page.getByRole('button', { name: `Renew ${barcode}` }).click()
        await expect(page.getByText(`${title} is now due on ${after}.`)).toBeVisible()
        await expect(row).toContainText(after)

        // The one renewal is used up, and the button says so.
        await expect(page.getByRole('button', { name: `Renew ${barcode}` })).toBeDisabled()
        await expect(page.getByTitle('No renewals left')).toBeVisible()
        // Said in words too, for touch screens.
        await expect(row.getByTestId('renew-reason')).toHaveText('No renewals left')

        expect((await request.post(`${API}/loans/${loanId}/return`)).ok()).toBeTruthy()
    } finally {
        await setRules(rules)
    }
})

// Nothing can be made overdue through the API, so the list is answered by the test.
test('the overdue page shows who to chase', async ({ page }) => {
    await page.route(`${API}/loans/overdue?*`, (route) =>
        route.fulfill({
            headers: {
                'access-control-allow-origin': '*',
                'access-control-expose-headers': 'X-Total-Count',
                'x-total-count': '1',
            },
            json: [{
                loanId: 1, entranceId: 2, memberName: 'Late Reader', memberPhone: '0770000000', bookCopiesId: 3,
                barcode, bookTitle: title, issueDate: '2026-01-01', dueDate: '2026-01-15', returnDate: null,
                loanStatus: 'Active', renewalCount: 0, maxRenewals: 2, isOverdue: true, daysOverdue: 4,
            }],
        }),
    )
    await signIn(page)
    await page.goto('/loans/overdue')
    const row = page.getByRole('row').filter({ hasText: barcode })
    for (const text of ['Late Reader', '0770000000', title, '2026-01-15', '4 days']) {
        await expect(row).toContainText(text)
    }
    await page.getByRole('button', { name: `Return ${barcode}` }).click()
    await expect(page.getByRole('dialog')).toContainText('Late Reader')
})

test('the loans API refuses bad requests', async ({ request }) => {
    const rejected = await request.post(`${API}/loans`, { data: { entranceId: 0, barcode: ' ' } })
    expect(rejected.status()).toBe(400)
    const problem = await rejected.text()
    expect(problem).toContain('Member is required')
    expect(problem).toContain('Barcode is required')

    expect((await request.get(`${API}/loans/1`)).status()).toBe(404)
    expect((await request.get(`${API}/loans/borrower/1`)).status()).toBe(404)
    expect((await request.post(`${API}/loans/1/return`)).status()).toBe(400)
    expect((await request.post(`${API}/loans/1/renew`)).status()).toBe(400)
    expect((await request.get(`${API}/loans/overdue`)).ok()).toBeTruthy()
})

import { execFileSync } from 'node:child_process'
import { expect } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import { API, get, signIn, test } from './helpers'
import type { Row } from './helpers'

const run = Date.now().toString(36)
const title = `E2E fines ${run}`
const paidBarcode = `PWF-${run}`
const waivedBarcode = `PWF2-${run}`
const amounts: Record<string, number> = {}
const loans: Record<string, number> = {}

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

// Nothing can be made overdue through the API, so the due date is moved in the local database.
function backdate(loanId: number) {
    execFileSync('docker', [
        'exec', 'xl-postgres', 'psql', '-U', 'xl', '-d', 'lms_dev', '-q', '-v', 'ON_ERROR_STOP=1', '-c',
        `UPDATE tblloan SET issue_date = now() - interval '60 days', due_date = now() - interval '30 days' WHERE loan_id = ${Number(loanId)}`,
    ])
}

test.beforeAll(async ({ request }) => {
    const primaryLanguageId = await addMaster(request, 'languages', 'languageId', { language: `Lang F ${run}` })
    const bookTypeId = await addMaster(request, 'book-types', 'bookTypeId', { bookType: `Type F ${run}` })
    const deweyId = await addMaster(request, 'dewey-classes', 'deweyId', { deweyNumber: `F-${run}`, deweyCaption: `Caption F ${run}` })
    const publisherId = await addMaster(request, 'publishers', 'publisherId', { publisherName: `Publisher F ${run}` })
    const statuses = await get(request, 'master/book-statuses')
    const bookStatusId = statuses.find((s) => s.bookStatus === 'Available')!.bookStatusId
    const memberStatuses = await get(request, 'master/member-statuses')
    const memberStatusId = memberStatuses.find((s) => s.status === 'Active')!.memberStatusId

    const bookId = await create(request, 'books', {
        title, primaryLanguageId, bookTypeId, deweyId, publisherId, authorIds: [], genreIds: [],
    })
    const memberId = await create(request, 'members', { firstName: 'Late', lastName: run, memberStatusId })
    for (const barcode of [paidBarcode, waivedBarcode]) {
        await create(request, 'book-copies', { bookId, barcode, bookStatusId, condition: 'Good' })
        loans[barcode] = await create(request, 'loans', { entranceId: memberId, barcode })
        backdate(loans[barcode])
    }
})

test('return late, then collect one fine and waive the other', async ({ page, request }) => {
    const rules = await get<{ fineRatePerDay: number }>(request, 'settings/loan')
    expect(rules.fineRatePerDay).toBeGreaterThan(0)
    for (const barcode of [paidBarcode, waivedBarcode]) {
        const loan = await get<{ daysOverdue: number }>(request, `loans/${loans[barcode]}`)
        expect(loan.daysOverdue).toBeGreaterThan(0)
        amounts[barcode] = loan.daysOverdue * rules.fineRatePerDay
    }
    const money = (amount: number) => `Rs ${amount.toLocaleString('en-US')}`
    await signIn(page)

    await test.step('the overdue page shows the fine so far', async () => {
        await page.goto('/loans/overdue')
        await page.getByRole('textbox', { name: 'Search overdue loans' }).fill(run)
        const row = page.getByRole('row').filter({ hasText: paidBarcode })
        await expect(row).toContainText(money(amounts[paidBarcode]))
    })

    await test.step('returning says what is due', async () => {
        await page.getByRole('button', { name: `Return ${paidBarcode}` }).click()
        await expect(page.getByRole('dialog')).toContainText(money(amounts[paidBarcode]))
        await page.getByRole('dialog').getByRole('button', { name: 'Confirm Return' }).click()
        await expect(page.getByText(`A fine of ${money(amounts[paidBarcode])} is due`)).toBeVisible()

        await page.goto('/loans')
        await page.getByRole('textbox', { name: 'Return barcode' }).fill(waivedBarcode)
        await page.getByRole('button', { name: 'Return', exact: true }).click()
        await expect(page.getByText(`A fine of ${money(amounts[waivedBarcode])} is due`)).toBeVisible()
    })

    await page.goto('/fines')
    await page.getByRole('textbox', { name: 'Search fines' }).fill(run)
    const paid = page.getByRole('row').filter({ hasText: paidBarcode })
    const waived = page.getByRole('row').filter({ hasText: waivedBarcode })

    await test.step('collect', async () => {
        await expect(paid).toContainText('Pending')
        await expect(paid).toContainText(money(amounts[paidBarcode]))
        await page.getByRole('button', { name: `Collect ${paidBarcode}` }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Confirm Payment' }).click()
        await expect(paid).toContainText('Paid')
        await expect(paid).toContainText(/REC-\d{6}/)
        await expect(page.getByRole('button', { name: `Collect ${paidBarcode}` })).toHaveCount(0)
        await expect(page.getByRole('button', { name: `Waive ${paidBarcode}` })).toHaveCount(0)
    })

    await test.step('waive needs a reason', async () => {
        await page.getByRole('button', { name: `Waive ${waivedBarcode}` }).click()
        const confirm = page.getByRole('dialog').getByRole('button', { name: 'Confirm Waive' })
        await expect(confirm).toBeDisabled()
        await page.getByRole('textbox', { name: 'Waive reason' }).fill('First offence')
        await confirm.click()
        await expect(waived).toContainText('Waived')
        await expect(waived).toContainText('First offence')
        await expect(page.getByRole('button', { name: `Collect ${waivedBarcode}` })).toHaveCount(0)
    })

    await test.step('neither can be closed twice', async () => {
        const fine = await get<{ fineId: number }>(request, `fines/loan/${loans[paidBarcode]}`)
        const again = await request.post(`${API}/fines/${fine.fineId}/pay`, { data: {} })
        expect(again.status()).toBe(400)
        expect(await again.text()).toContain('already been paid')
        const waive = await request.post(`${API}/fines/${fine.fineId}/waive`, { data: { reason: 'no' } })
        expect(waive.status()).toBe(400)

        const other = await get<{ fineId: number }>(request, `fines/loan/${loans[waivedBarcode]}`)
        const pay = await request.post(`${API}/fines/${other.fineId}/pay`, { data: {} })
        expect(await pay.text()).toContain('has been waived')
    })
})

test('the fines API refuses bad requests', async ({ request }) => {
    const noReason = await request.post(`${API}/fines/1/waive`, { data: { reason: ' ' } })
    expect(noReason.status()).toBe(400)
    expect(await noReason.text()).toContain('A reason is required')
    expect((await request.post(`${API}/fines/1/pay`, { data: {} })).status()).toBe(400)
    expect((await request.get(`${API}/fines/1`)).status()).toBe(404)
    expect((await request.get(`${API}/fines/loan/1`)).status()).toBe(404)
})

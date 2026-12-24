import { expect } from '@playwright/test'
import { choose, get, signIn, test } from './helpers'
import { backdate, create, seedCatalogue } from './seed'

// One librarian's day, every step through the screens. Only the book itself is set up
// beforehand, and the due date is moved in the local database to make the loan late.
const run = Date.now().toString(36)
const title = `E2E day ${run}`
const barcode = `PWD-${run}`
const lastName = `Day${run}`

test.beforeAll(async ({ request }) => {
    const catalogue = await seedCatalogue(request, `D ${run}`)
    await create(request, 'books', { ...catalogue.book, title })
})

test('add a member and a copy, issue it, take it back late and collect the fine', async ({ page, request }) => {
    test.setTimeout(180_000)
    await signIn(page)
    let memberId = ''
    let amount = ''

    await test.step('add the member', async () => {
        await page.goto('/members/new')
        await page.getByRole('textbox', { name: 'First name' }).fill('Daily')
        await page.getByRole('textbox', { name: 'Last name' }).fill(lastName)
        await choose(page, 'Member status', 'Active')
        await page.getByRole('button', { name: 'Save Member' }).click()
        await page.waitForURL('**/members')

        await page.getByRole('textbox', { name: 'Search members' }).fill(lastName)
        const row = page.getByRole('row').filter({ hasText: lastName })
        await expect(row).toHaveCount(1)
        memberId = (await row.textContent())!.match(/ID (\d+)/)![1]
    })

    await test.step('add the copy', async () => {
        await page.goto('/books/copies')
        await page.getByRole('button', { name: 'Add Copy' }).click()
        const dialog = page.getByRole('dialog')
        await choose(page, 'Book', title)
        await dialog.getByLabel('Barcode', { exact: true }).fill(barcode)
        await dialog.getByRole('button', { name: 'Save Copy' }).click()
        await expect(dialog).toBeHidden()
        await page.getByRole('textbox', { name: 'Search copies' }).fill(barcode)
        await expect(page.getByRole('row').filter({ hasText: barcode })).toContainText('Available')
    })

    await test.step('issue it', async () => {
        await page.goto('/loans/issue')
        await page.getByRole('textbox', { name: 'Membership ID' }).fill(memberId)
        await page.getByRole('button', { name: 'Find' }).click()
        await expect(page.getByTestId('member-card')).toContainText(lastName)
        await page.getByRole('textbox', { name: 'Book barcode' }).fill(barcode)
        await page.getByRole('button', { name: 'Look up' }).click()
        await expect(page.getByTestId('copy-card')).toContainText(title)
        await page.getByRole('button', { name: 'Issue Loan' }).click()
        await page.waitForURL('**/loans')
    })

    await test.step('a month later it is overdue', async () => {
        const [loan] = await get<{ loanId: number }[]>(request, `loans?search=${barcode}`)
        backdate(loan.loanId)

        await page.goto('/loans/overdue')
        await page.getByRole('textbox', { name: 'Search overdue loans' }).fill(barcode)
        const row = page.getByRole('row').filter({ hasText: barcode })
        await expect(row).toContainText(`Daily ${lastName}`)
        await expect(row).toContainText(/\d+ days/)
    })

    await test.step('return it late', async () => {
        await page.goto('/loans')
        await page.getByRole('textbox', { name: 'Return barcode' }).fill(barcode)
        await page.getByRole('button', { name: 'Return', exact: true }).click()
        const notice = page.getByText(/A fine of Rs [\d,]+ is due/)
        await expect(notice).toBeVisible()
        amount = (await notice.textContent())!.match(/Rs [\d,]+/)![0]
    })

    await test.step('collect the fine', async () => {
        await page.goto('/fines')
        await page.getByRole('textbox', { name: 'Search fines' }).fill(barcode)
        const row = page.getByRole('row').filter({ hasText: barcode })
        await expect(row).toContainText('Pending')
        await expect(row).toContainText(amount)
        await page.getByRole('button', { name: `Collect ${barcode}` }).click()
        await page.getByRole('dialog').getByRole('button', { name: 'Confirm Payment' }).click()
        await expect(row).toContainText('Paid')
        await expect(row).toContainText(/REC-\d{6}/)
    })
})

import { expect } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import { API, choose, get, signIn, test } from './helpers'
import type { Row } from './helpers'

const run = Date.now().toString(36)
const title = `E2E copies ${run}`
const shelfType = `E2E shelf ${run}`
const barcode = `PW-${run}`
let bookId = 0

async function addMaster(request: APIRequestContext, path: string, key: string, data: Row) {
    const response = await request.post(`${API}/master/${path}`, {
        data: { id: 0, vAction: 'ADD', ...data },
    })
    expect(response.ok()).toBeTruthy()
    const name = Object.values(data)[0]
    const rows = await get(request, `master/${path}`)
    return rows.find((row) => Object.values(row).includes(name))![key]
}

test.beforeAll(async ({ request }) => {
    const primaryLanguageId = await addMaster(request, 'languages', 'languageId', { language: `Lang ${run}` })
    const bookTypeId = await addMaster(request, 'book-types', 'bookTypeId', { bookType: `Type ${run}` })
    const deweyId = await addMaster(request, 'dewey-classes', 'deweyId', { deweyNumber: `C-${run}`, deweyCaption: `Caption ${run}` })
    const publisherId = await addMaster(request, 'publishers', 'publisherId', { publisherName: `Publisher ${run}` })
    await addMaster(request, 'shelf-types', 'shelfTypeId', { shelfType })

    const response = await request.post(`${API}/books`, {
        data: { title, primaryLanguageId, bookTypeId, deweyId, publisherId, authorIds: [], genreIds: [] },
    })
    expect(response.ok()).toBeTruthy()
    bookId = (await response.json()) as number
})

async function counts(request: APIRequestContext) {
    const book = await get<{ totalCopies: number; availableCopies: number }>(request, `books/${bookId}`)
    return [book.totalCopies, book.availableCopies]
}

async function openCopies(page: Page) {
    await page.goto('/books/copies')
    await page.getByRole('textbox', { name: 'Search copies' }).fill(run)
}

// The button only looks disabled until the statuses arrive, so a click before then is lost.
async function openAddCopy(page: Page) {
    const button = page.getByRole('button', { name: 'Add Copy' })
    await expect(button).not.toHaveClass(/cursor-not-allowed/)
    await button.click()
}

test('add, edit and remove a copy of a book', async ({ page, request }) => {
    await signIn(page)
    await openCopies(page)
    const dialog = page.getByRole('dialog')
    const row = page.getByRole('row').filter({ hasText: barcode })

    await test.step('add', async () => {
        await openAddCopy(page)
        await choose(page, 'Book', title)
        await dialog.getByLabel('Barcode', { exact: true }).fill(barcode)
        await page.getByRole('combobox', { name: 'Status', exact: true }).click()
        await expect(page.getByRole('option', { name: 'Issued', exact: true })).toHaveCount(0)
        await page.keyboard.press('Escape')
        await choose(page, 'Shelf type', shelfType)
        await dialog.getByLabel('Shelf location', { exact: true }).fill('A-12')
        await dialog.getByLabel('Acquisition date', { exact: true }).fill('2026-01-05')
        await dialog.getByLabel('Purchase price', { exact: true }).fill('1250.50')
        await dialog.getByRole('button', { name: 'Save Copy' }).click()
        await expect(dialog).toBeHidden()

        await expect(row).toHaveCount(1)
        for (const text of [title, 'Available', 'A-12', shelfType, 'Good', '2026-01-05', 'Rs 1250.50']) {
            await expect(row).toContainText(text)
        }
        expect(await counts(request)).toEqual([1, 1])
    })

    await test.step('the barcode is refused a second time', async () => {
        await page.getByRole('button', { name: 'Add Copy' }).click()
        await choose(page, 'Book', title)
        await dialog.getByLabel('Barcode', { exact: true }).fill(barcode)
        await dialog.getByRole('button', { name: 'Save Copy' }).click()
        await expect(page.getByText('This barcode is already in use')).toBeVisible()
        await dialog.getByRole('button', { name: 'Cancel' }).click()
        await expect(dialog).toBeHidden()
    })

    await test.step('edit', async () => {
        await page.getByRole('button', { name: `Edit copy ${barcode}` }).click()
        await expect(dialog.getByLabel('Barcode', { exact: true })).toHaveValue(barcode)
        await expect(dialog.getByLabel('Barcode', { exact: true })).not.toBeEditable()
        await expect(dialog.getByLabel('Purchase price', { exact: true })).toHaveValue('1250.5')
        await choose(page, 'Status', 'Damaged')
        await choose(page, 'Condition', 'Poor')
        await dialog.getByLabel('Shelf location', { exact: true }).fill('B-02')
        await dialog.getByRole('button', { name: 'Update Copy' }).click()
        await expect(dialog).toBeHidden()

        for (const text of ['Damaged', 'Poor', 'B-02']) {
            await expect(row).toContainText(text)
        }
        expect(await counts(request)).toEqual([1, 0])
    })

    await test.step('remove', async () => {
        await page.getByRole('button', { name: `Remove copy ${barcode}` }).click()
        await dialog.getByRole('button', { name: 'Remove', exact: true }).click()
        await expect(dialog).toBeHidden()
        await expect(page.getByText('No data found!')).toBeVisible()
        expect(await counts(request)).toEqual([0, 0])
    })
})

test('the copies API rejects bad input', async ({ request }) => {
    const rejected = await request.post(`${API}/book-copies`, {
        data: { bookId, barcode: ' ', bookStatusId: 0, condition: 'Mint' },
    })
    expect(rejected.status()).toBe(400)
    const problem = await rejected.text()
    for (const field of ['Barcode', 'BookStatusId', 'Condition']) {
        expect(problem).toContain(field)
    }

    expect((await request.get(`${API}/book-copies/1`)).status()).toBe(404)
    expect((await request.get(`${API}/book-copies/barcode?barcode=none-${run}`)).status()).toBe(404)
    expect((await request.delete(`${API}/book-copies/1`)).status()).toBe(400)
})

test('a copy needs a book and a barcode', async ({ page }) => {
    await signIn(page)
    await page.goto('/books/copies')
    await openAddCopy(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Save Copy' }).click()
    await expect(page.getByText('Book is required')).toBeVisible()
    await expect(page.getByText('Barcode is required')).toBeVisible()
})

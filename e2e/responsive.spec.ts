import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { get, signIn, test } from './helpers'
import { addMaster, backdate, create, seedCatalogue } from './seed'

const run = Date.now().toString(36)
// Long values on purpose: they are what pushes a page sideways.
const title = `E2E responsive ${run} The Extraordinarily Long Title of a Very Thorough Reference Book`
const lastName = `Wickramasinghe-Bandaranayake ${run}`
const late = `PWR-${run}-overdue-copy`
const returned = `PWR2-${run}`
// Shares nothing with `run`, so that a search for one book cannot find the other.
const otherTag = [...run].reverse().join('')
const otherTitle = `E2E other book ${otherTag}`
let bookId = 0
let memberId = 0

const WIDTHS = [360, 768, 1280]
const SHOTS = path.resolve(__dirname, '../../qa/screens/S8')

test.beforeAll(async ({ request }) => {
    const catalogue = await seedCatalogue(request, `R ${run}`)
    bookId = await create(request, 'books', { ...catalogue.book, title, isbn: null })
    await create(request, 'books', { ...catalogue.book, title: otherTitle, isbn: null })
    // The two widest master-data tables need a row with long values.
    await addMaster(request, 'authors', 'authorId', {
        firstName: `Bartholomew-Alexander ${run}`, middleName: 'Maximilian', lastName,
        birthDate: '1900-01-01', deathDate: '1990-12-31',
    })
    const [colour] = await get(request, 'master/colour-codes')
    const colourCodeId = colour
        ? (colour.colourCodeId as number)
        : await addMaster(request, 'colour-codes', 'colourCodeId', { colour: `Colour ${run}`, rotationalOrder: 1 })
    await addMaster(request, 'student-batches', 'studentBatchId', {
        batchName: `Batch of the Extraordinarily Long Name ${run}`, schoolYear: 2026, colourCodeId, maxBooksAllowed: 3,
    })
    memberId = await create(request, 'members', {
        firstName: 'Responsive', lastName, memberStatusId: catalogue.memberStatusId,
        phonePrimary: '0771234567', email: `responsive.${run}@example.test`,
    })
    for (const barcode of [late, returned]) {
        await create(request, 'book-copies', { bookId, barcode, bookStatusId: catalogue.bookStatusId, condition: 'Good' })
    }
    backdate(await create(request, 'loans', { entranceId: memberId, barcode: late }))
    const second = await create(request, 'loans', { entranceId: memberId, barcode: returned })
    backdate(second)
    await create(request, `loans/${second}/return`, {})
    mkdirSync(SHOTS, { recursive: true })
})

/** The page must not scroll sideways, and no control may be cut off outside a scrolling box. */
async function expectFits(page: Page, name: string, width: number) {
    await page.waitForLoadState('networkidle')
    await expect(page.locator('main .animate-spin, main .animate-pulse')).toHaveCount(0)
    const size = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
    }))
    expect.soft(size.scroll, `${name} at ${width}px scrolls sideways`).toBeLessThanOrEqual(size.client)
    const lost = await page.evaluate(() => {
        const scrolls = (element: Element) => {
            for (let box = element.parentElement; box; box = box.parentElement) {
                const overflow = getComputedStyle(box).overflowX
                if ((overflow === 'auto' || overflow === 'scroll') && box !== document.body) {
                    const rect = box.getBoundingClientRect()
                    if (rect.left >= -1 && rect.right <= window.innerWidth + 1) return true
                }
            }
            return false
        }
        return [...document.querySelectorAll('main button, main a, main input, main textarea, main [role="tab"], header button')]
            .filter((element) => {
                const rect = element.getBoundingClientRect()
                if (!rect.width || !rect.height) return false
                const style = getComputedStyle(element)
                // react-select keeps an invisible input for keyboard focus.
                if (style.visibility === 'hidden' || style.opacity === '0') return false
                return (rect.right > window.innerWidth + 1 || rect.left < -1) && !scrolls(element)
            })
            .map((element) => element.getAttribute('aria-label') || element.textContent?.trim() || element.outerHTML.slice(0, 80))
    })
    expect.soft(lost, `${name} at ${width}px has controls out of reach`).toEqual([])
    await page.screenshot({ path: path.join(SHOTS, `${name}-${width}.png`), fullPage: true })
}

/** Visible without swiping a table sideways. */
async function expectReachable(width: number, ...controls: Locator[]) {
    for (const control of controls) {
        await expect(control).toBeVisible()
        const box = (await control.boundingBox())!
        expect.soft(box.x, `${control} at ${width}px`).toBeGreaterThanOrEqual(0)
        expect.soft(box.x + box.width, `${control} at ${width}px needs sideways scrolling`).toBeLessThanOrEqual(width)
    }
}

for (const width of WIDTHS) {
    test.describe(`at ${width}px`, () => {
        test.use({ viewport: { width, height: 800 } })

        test('the sign-in and offline pages fit', async ({ page }) => {
            await page.goto('/sign-in')
            await expectFits(page, 'sign-in', width)
            await page.goto('/offline.html')
            await expectFits(page, 'offline', width)
        })

        test('every signed-in page fits', async ({ page }) => {
            test.setTimeout(240_000)
            await signIn(page)
            const routes: [string, string, string?][] = [
                ['home', '/home'],
                ['dashboard', '/dashboard', 'Overdue Now'],
                ['books', `/books`],
                ['book-new', '/books/new'],
                ['book-edit', `/books/${bookId}/edit`],
                ['copies', '/books/copies'],
                ['members', '/members'],
                ['member-new', '/members/new'],
                ['member-edit', `/members/${memberId}/edit`],
                ['issue', '/loans/issue'],
                ['loans', '/loans'],
                ['overdue', '/loans/overdue'],
                ['fines', '/fines'],
                ['reports', '/reports'],
                ['master-data', '/master-data'],
                ['settings', '/settings'],
            ]
            for (const [name, url, expected] of routes) {
                await page.goto(url)
                await expect(page.locator('main')).toBeVisible()
                await page.waitForLoadState('networkidle')
                if (expected) await expect(page.getByText(expected).locator('visible=true').first()).toBeVisible()
                if (name === 'dashboard') {
                    // The bars grow into place; there is no event for the end of it.
                    await expect(page.getByTestId('loan-activity').locator('.apexcharts-canvas')).toBeVisible()
                    await page.waitForTimeout(1500)
                }
                await expectFits(page, name, width)
            }

            await test.step('lists with a row found', async () => {
                await page.goto('/loans')
                await page.getByRole('textbox', { name: 'Search loans' }).fill(run)
                await expectReachable(width,
                    page.getByRole('button', { name: `Renew ${late}` }),
                    page.getByRole('button', { name: `Return ${late}` }))
                await expectFits(page, 'loans-rows', width)

                await page.goto('/loans/overdue')
                await page.getByRole('textbox', { name: 'Search overdue loans' }).fill(run)
                await expectReachable(width, page.getByRole('button', { name: `Return ${late}` }))
                await expectFits(page, 'overdue-rows', width)

                await page.goto('/books/copies')
                await page.getByRole('textbox', { name: 'Search copies' }).fill(run)
                await expectReachable(width,
                    page.getByRole('button', { name: `Edit copy ${late}` }),
                    page.getByRole('button', { name: `Remove copy ${late}` }))
                await expectFits(page, 'copies-rows', width)
                await page.getByRole('button', { name: `Edit copy ${late}` }).click()
                await expect(page.getByRole('dialog')).toBeVisible()
                await expectFits(page, 'copies-dialog', width)

                await page.goto('/members')
                await page.getByRole('textbox', { name: 'Search members' }).fill(run)
                await expectReachable(width, page.getByRole('button', { name: `Edit Responsive ${lastName}` }))
                await expectFits(page, 'members-rows', width)

                await page.goto('/fines')
                await page.getByRole('textbox', { name: 'Search fines' }).fill(run)
                await expectReachable(width,
                    page.getByRole('button', { name: `Collect ${returned}` }),
                    page.getByRole('button', { name: `Waive ${returned}` }))
                await expectFits(page, 'fines-rows', width)
                if (width === 360) {
                    // A small phone: the close button must not lie on the dialog's text.
                    await page.setViewportSize({ width, height: 640 })
                    await page.getByRole('button', { name: `Collect ${returned}` }).click()
                    const dialog = page.getByRole('dialog')
                    await expect(dialog.getByRole('heading', { name: 'Collect Fine Payment' })).toBeVisible()
                    // Let the dialog finish growing.
                    await page.waitForTimeout(500)
                    // Scrolled to the end, as when reaching for Confirm.
                    await dialog.getByRole('button', { name: 'Confirm Payment' }).scrollIntoViewIfNeeded()
                    const covered = await dialog.locator('.close-button').evaluate((close) => {
                        const button = close.getBoundingClientRect()
                        const body = close.parentElement!.querySelector('[data-testid="dialog-scroll"]')!
                        const box = body.getBoundingClientRect()
                        return !(button.bottom <= box.top || button.left >= box.right)
                    })
                    expect.soft(covered, 'the close button lies over the scrolling text').toBeFalsy()
                    await page.screenshot({ path: path.join(SHOTS, 'fines-collect-360x640.png') })
                    await expectReachable(width,
                        dialog.getByRole('button', { name: 'Cancel' }),
                        dialog.getByRole('button', { name: 'Confirm Payment' }))
                    await page.setViewportSize({ width, height: 800 })
                    await dialog.getByRole('button', { name: 'Cancel' }).click()
                    await expect(dialog).toBeHidden()
                }

                await page.goto('/books')
                const search = page.getByPlaceholder('Search by title, ISBN, author…')
                const other = page.getByRole('button', { name: `Edit ${otherTitle}` })
                await search.fill(otherTag)
                await expect(other).toBeVisible()
                await search.fill(run)
                await expectReachable(width, page.getByRole('button', { name: `Edit ${title}` }))
                await expect(other).toHaveCount(0)
                await expectFits(page, 'books-rows', width)

                await page.goto('/loans/issue')
                await page.getByRole('textbox', { name: 'Membership ID' }).fill(String(memberId))
                await page.getByRole('button', { name: 'Find' }).click()
                await expect(page.getByTestId('member-card')).toBeVisible()
                await expectFits(page, 'issue-member', width)
            })

            for (const [name, url] of [['master-data', '/master-data'], ['settings', '/settings']]) {
                await page.goto(url)
                await page.waitForLoadState('networkidle')
                const tabs = page.getByRole('tab')
                const count = await tabs.count()
                for (let index = 0; index < count; index++) {
                    await tabs.nth(index).click()
                    await expectFits(page, `${name}-tab${index}`, width)
                    const label = (await tabs.nth(index).textContent())!
                    const edits = page.locator('main button[aria-label^="Edit "]').locator('visible=true')
                    const wide = ['Authors', 'Student Batches'].includes(label)
                    if (wide || (await edits.count())) await expectReachable(width, edits.first())
                }
            }
        })
    })
}

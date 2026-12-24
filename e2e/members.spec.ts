import { test, expect } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import { signInUserData } from '../src/mock/data/authData'

const API = 'http://localhost:5320/api'
const run = Date.now().toString(36)
const firstName = 'Pwtest'
const lastName = `Member${run}`
const batchName = `E2E batch ${run}`

type Row = Record<string, string | number>

async function list(request: APIRequestContext, path: string) {
    const response = await request.get(`${API}/master/${path}`)
    expect(response.ok()).toBeTruthy()
    return (await response.json()) as Row[]
}

async function add(request: APIRequestContext, path: string, data: Row) {
    const response = await request.post(`${API}/master/${path}`, {
        data: { id: 0, vAction: 'ADD', ...data },
    })
    expect(response.ok()).toBeTruthy()
}

async function signIn(page: Page) {
    const user = signInUserData[0]
    await page.goto('/sign-in')
    await page.getByPlaceholder('Email').fill(user.email)
    await page.getByPlaceholder('Password').fill(user.password)
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

async function choose(page: Page, field: string, option: string | RegExp) {
    await page.getByRole('combobox', { name: field }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
}

async function search(page: Page, term: string) {
    await page.getByRole('textbox', { name: 'Search members' }).fill(term)
}

test.beforeAll(async ({ request }) => {
    const statuses = await list(request, 'member-statuses')
    for (const status of ['Active', 'Suspended']) {
        if (!statuses.some((s) => s.status === status)) {
            await add(request, 'member-statuses', { status })
        }
    }

    const colour = `E2E ${run}`
    await add(request, 'colour-codes', { colour, rotationalOrder: 1 })
    const colourCodeId = (await list(request, 'colour-codes')).find((c) => c.colour === colour)!.colourCodeId
    await add(request, 'student-batches', { batchName, schoolYear: 2026, colourCodeId, maxBooksAllowed: 4 })
})

test('add, search, edit and change the status of a member', async ({ page }) => {
    await signIn(page)
    await page.goto('/members')

    await test.step('add', async () => {
        await page.getByRole('button', { name: 'Add Member' }).click()
        await page.getByRole('textbox', { name: 'First name' }).fill(firstName)
        await page.getByRole('textbox', { name: 'Last name' }).fill(lastName)
        await page.getByRole('textbox', { name: 'Primary phone' }).fill('0771234567')
        await page.getByLabel('Date of birth').fill('2012-03-04')
        await page.getByLabel('Membership date').fill('2026-01-05')
        await page.getByRole('spinbutton', { name: 'Membership fee' }).fill('500')
        await choose(page, 'Member status', 'Active')
        await choose(page, 'Student batch', new RegExp(batchName))
        await page.getByRole('button', { name: 'Save Member' }).click()
        await page.waitForURL('**/members')
    })

    const row = page.getByRole('row').filter({ hasText: lastName })

    await test.step('search', async () => {
        await search(page, `no-such-member-${run}`)
        await expect(page.getByText('No data found!')).toBeVisible()
        await search(page, lastName)
        await expect(row).toHaveCount(1)
        await expect(row).toContainText('0771234567')
        await expect(row).toContainText(batchName)
        await expect(row).toContainText('2026-01-05')
        await expect(row).toContainText('Active')
    })

    await test.step('edit', async () => {
        await page.getByRole('button', { name: `Edit ${firstName} ${lastName}` }).click()
        await expect(page.getByRole('textbox', { name: 'First name' })).toHaveValue(firstName)
        await expect(page.getByLabel('Date of birth')).toHaveValue('2012-03-04')
        await expect(page.getByText('No face vector stored')).toBeVisible()
        await page.getByRole('textbox', { name: 'Primary phone' }).fill('0719998888')
        await page.getByRole('button', { name: 'Save Changes' }).click()
        await page.waitForURL('**/members')
        await search(page, lastName)
        await expect(row).toContainText('0719998888')
        await expect(row).toContainText(batchName)
    })

    await test.step('change status', async () => {
        await page.getByRole('button', { name: `Edit ${firstName} ${lastName}` }).click()
        await expect(page.getByRole('textbox', { name: 'Primary phone' })).toHaveValue('0719998888')
        await choose(page, 'Member status', 'Suspended')
        await page.getByRole('button', { name: 'Save Changes' }).click()
        await page.waitForURL('**/members')
        await search(page, lastName)
        await expect(row).toContainText('Suspended')
    })
})

test('the members API rejects bad input and returns no face data', async ({ request }) => {
    const rejected = await request.post(`${API}/members`, {
        data: { firstName: '', lastName: 'x', email: 'not-an-email', memberStatusId: 0 },
    })
    expect(rejected.status()).toBe(400)
    const problem = await rejected.text()
    expect(problem).toContain('MemberStatusId')
    expect(problem).not.toContain('not-an-email')

    expect((await request.get(`${API}/members/1`)).status()).toBe(404)

    const all = (await (await request.get(`${API}/members`)).json()) as Row[]
    for (const member of all) {
        expect(Object.keys(member).filter((key) => /face/i.test(key))).toEqual(['faceVectorStored'])
    }
})

test('a member needs a name and a status', async ({ page }) => {
    await signIn(page)
    await page.goto('/members/new')
    await page.getByRole('button', { name: 'Save Member' }).click()
    await expect(page.getByText('First name is required')).toBeVisible()
    await expect(page.getByText('Last name is required')).toBeVisible()
    await expect(page.getByText('Status is required')).toBeVisible()
})

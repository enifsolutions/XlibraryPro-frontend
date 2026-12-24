import { test, expect } from '@playwright/test'
import { API, choose, get, signIn } from './helpers'

const run = Date.now().toString(36)
const colour = `Colour ${run}`

type Field = { label: string; key: string; add: string; edit?: string; kind?: 'colour' }

const name = (label: string, key: string): Field[] => [
    { label, key, add: `${label} ${run}`, edit: `${label} ${run} edited` },
]

// Colour codes come first: a student batch needs one.
const entities: { tab: string; label: string; resource: string; fields: Field[] }[] = [
    {
        tab: 'Colour Codes', label: 'Colour Code', resource: 'colour-codes',
        fields: [
            { label: 'Colour', key: 'colour', add: colour },
            { label: 'Rotation Order', key: 'rotationalOrder', add: '2', edit: '3' },
        ],
    },
    { tab: 'Book Types', label: 'Book Type', resource: 'book-types', fields: name('Book Type', 'bookType') },
    { tab: 'Genres', label: 'Genre', resource: 'genres', fields: name('Genre', 'genreFormName') },
    { tab: 'Languages', label: 'Language', resource: 'languages', fields: name('Language', 'language') },
    {
        tab: 'Dewey Classes', label: 'Dewey Class', resource: 'dewey-classes',
        fields: [
            { label: 'Number', key: 'deweyNumber', add: `N-${run}` },
            { label: 'Caption', key: 'deweyCaption', add: `Caption ${run}`, edit: `Caption ${run} edited` },
        ],
    },
    { tab: 'Publishers', label: 'Publisher', resource: 'publishers', fields: name('Publisher', 'publisherName') },
    {
        tab: 'Authors', label: 'Author', resource: 'authors',
        fields: [
            { label: 'First Name', key: 'firstName', add: `Author${run}` },
            { label: 'Last Name', key: 'lastName', add: 'Silva', edit: 'Perera' },
            { label: 'Born', key: 'birthDate', add: '1950-02-03' },
            { label: 'Died', key: 'deathDate', add: '2001-04-05' },
            { label: 'Notes', key: 'notes', add: 'Added by a test', edit: 'Edited by a test' },
        ],
    },
    { tab: 'Book Statuses', label: 'Book Status', resource: 'book-statuses', fields: name('Book Status', 'bookStatus') },
    { tab: 'Shelf Types', label: 'Shelf Type', resource: 'shelf-types', fields: name('Shelf Type', 'shelfType') },
    { tab: 'Member Statuses', label: 'Member Status', resource: 'member-statuses', fields: name('Member Status', 'status') },
    { tab: 'Loan Statuses', label: 'Loan Status', resource: 'loan-statuses', fields: name('Loan Status', 'loanStatus') },
    {
        tab: 'Student Batches', label: 'Batch', resource: 'student-batches',
        fields: [
            { label: 'Batch Name', key: 'batchName', add: `Batch ${run}`, edit: `Batch ${run} edited` },
            { label: 'School Year', key: 'schoolYear', add: '2026' },
            { label: 'Colour Code', key: 'colourCodeId', add: colour, kind: 'colour' },
            { label: 'Max Books Allowed', key: 'maxBooksAllowed', add: '4', edit: '6' },
        ],
    },
]

test('every master data list can be added to and edited', async ({ page, request }) => {
    test.setTimeout(240_000)
    await signIn(page)
    await page.goto('/master-data')
    const dialog = page.getByRole('dialog')

    for (const entity of entities) {
        await test.step(entity.tab, async () => {
            await page.getByRole('tab', { name: entity.tab, exact: true }).click()
            await page.getByRole('button', { name: `Add ${entity.label}`, exact: true }).click()
            for (const field of entity.fields) {
                if (field.kind === 'colour') await choose(page, field.label, field.add)
                else await dialog.getByLabel(field.label, { exact: true }).fill(field.add)
            }
            await dialog.getByRole('button', { name: 'Add', exact: true }).click()
            await expect(dialog).toBeHidden()

            const search = page.getByRole('textbox', { name: `Search ${entity.tab.toLowerCase()}` })
            await search.fill(run)
            // The student batch list also matches on the colour name, which carries the run tag.
            const row = page.getByRole('row').filter({ hasText: run })
            await expect(row).toHaveCount(1)

            await row.getByRole('button', { name: /^Edit / }).click()
            for (const field of entity.fields.filter((f) => f.edit)) {
                const input = dialog.getByLabel(field.label, { exact: true })
                await expect(input).toHaveValue(field.add)
                await input.fill(field.edit!)
            }
            await dialog.getByRole('button', { name: 'Update', exact: true }).click()
            await expect(dialog).toBeHidden()

            const stored = (await get(request, `master/${entity.resource}`))
                .filter((item) => Object.values(item).some((v) => String(v).includes(run)))
            expect(stored).toHaveLength(1)
            for (const field of entity.fields) {
                if (field.kind !== 'colour') {
                    expect(String(stored[0][field.key])).toBe(field.edit ?? field.add)
                }
            }
        })
    }
})

test('a master data name cannot be blank', async ({ page, request }) => {
    await signIn(page)
    await page.goto('/master-data')
    await page.getByRole('tab', { name: 'Languages', exact: true }).click()
    await page.getByRole('button', { name: 'Add Language' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Add', exact: true }).click()
    await expect(page.getByText('Language is required')).toBeVisible()

    const rejected = await request.post(`${API}/master/languages`, {
        data: { id: 0, vAction: 'ADD', language: '   ' },
    })
    expect(rejected.status()).toBe(400)
})

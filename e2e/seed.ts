import { execFileSync } from 'node:child_process'
import { expect } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import { API, get } from './helpers'
import type { Row } from './helpers'

export async function create(request: APIRequestContext, path: string, data: object) {
    const response = await request.post(`${API}/${path}`, { data })
    expect(response.ok(), `POST ${path}`).toBeTruthy()
    return (await response.json()) as number
}

export async function addMaster(request: APIRequestContext, path: string, key: string, data: Row) {
    const response = await request.post(`${API}/master/${path}`, {
        data: { id: 0, vAction: 'ADD', ...data },
    })
    expect(response.ok()).toBeTruthy()
    const name = Object.values(data)[0]
    const rows = await get(request, `master/${path}`)
    return rows.find((row) => Object.values(row).includes(name))![key] as number
}

/** The lists a book, a copy and a member need. `book` has everything but the title. */
export async function seedCatalogue(request: APIRequestContext, tag: string) {
    const primaryLanguageId = await addMaster(request, 'languages', 'languageId', { language: `Lang ${tag}` })
    const bookTypeId = await addMaster(request, 'book-types', 'bookTypeId', { bookType: `Type ${tag}` })
    const deweyId = await addMaster(request, 'dewey-classes', 'deweyId', { deweyNumber: tag, deweyCaption: `Caption ${tag}` })
    const publisherId = await addMaster(request, 'publishers', 'publisherId', { publisherName: `Publisher ${tag}` })
    const statuses = await get(request, 'master/book-statuses')
    const bookStatusId = statuses.find((s) => s.bookStatus === 'Available')!.bookStatusId as number
    const memberStatuses = await get(request, 'master/member-statuses')
    const memberStatusId = memberStatuses.find((s) => s.status === 'Active')!.memberStatusId as number
    return {
        book: { primaryLanguageId, bookTypeId, deweyId, publisherId, authorIds: [], genreIds: [] },
        bookStatusId,
        memberStatusId,
    }
}

// Nothing can be made overdue through the API, so the due date is moved in the local database.
export function backdate(loanId: number) {
    execFileSync('docker', [
        'exec', 'xl-postgres', 'psql', '-U', 'xl', '-d', 'lms_dev', '-q', '-v', 'ON_ERROR_STOP=1', '-c',
        `UPDATE tblloan SET issue_date = now() - interval '60 days', due_date = now() - interval '30 days' WHERE loan_id = ${Number(loanId)}`,
    ])
}

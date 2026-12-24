import { readFileSync } from 'node:fs'
import path from 'node:path'
import { test as base, expect, request as playwrightRequest } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'

export const API = 'http://localhost:5320/api'

export type Row = Record<string, string | number | boolean | null>

export type Role = 'Administrator' | 'Librarian'

/** A seeded account (scripts/seed-admin.zsh). The file is outside both repositories. */
export function account(role: Role = 'Administrator') {
    const file = path.resolve(__dirname, '../../.secrets/qa_logins.txt')
    for (const line of readFileSync(file, 'utf8').split('\n')) {
        const [email, password, name] = line.split('\t')
        if (name === role) return { email, password }
    }
    throw new Error(`No ${role} in qa_logins.txt. Run scripts/seed-admin.zsh.`)
}

export async function apiToken(role: Role = 'Administrator') {
    const context = await playwrightRequest.newContext()
    const response = await context.post(`${API}/auth/login`, { data: account(role) })
    expect(response.status(), 'signing in to the API').toBe(200)
    const { accessToken } = (await response.json()) as { accessToken: string }
    await context.dispose()
    return accessToken
}

export const authorised = (token: string) =>
    playwrightRequest.newContext({ extraHTTPHeaders: { Authorization: `Bearer ${token}` } })

/** `request` calls the API as the administrator. Pages sign in through the screen. */
export const test = base.extend<object, { adminToken: string }>({
    adminToken: [
        async ({ browserName }, provide) => {
            expect(browserName).toBeTruthy()
            await provide(await apiToken())
        },
        { scope: 'worker' },
    ],
    request: async ({ adminToken }, provide) => {
        const context = await authorised(adminToken)
        await provide(context)
        await context.dispose()
    },
})

export async function get<T = Row[]>(request: APIRequestContext, path: string) {
    const response = await request.get(`${API}/${path}`)
    expect(response.ok()).toBeTruthy()
    return (await response.json()) as T
}

export async function fillSignIn(page: Page, email: string, password: string) {
    await page.getByPlaceholder('Email').fill(email)
    // Playwright puts the value into its error messages, so the error is replaced.
    await page
        .getByPlaceholder('Password')
        .fill(password)
        .catch(() => {
            throw new Error('Could not fill the password field')
        })
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
}

export async function signIn(page: Page, role: Role = 'Administrator') {
    const user = account(role)
    await page.goto('/sign-in')
    await fillSignIn(page, user.email, user.password)
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

export async function choose(page: Page, field: string, option: string) {
    await page.getByRole('combobox', { name: field, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
}

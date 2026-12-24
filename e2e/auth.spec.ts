import { rm } from 'node:fs/promises'
import path from 'node:path'
import { expect, request as playwrightRequest } from '@playwright/test'
import {
    API,
    account,
    apiToken,
    authorised,
    fillSignIn,
    signIn,
    test,
} from './helpers'

const signInUrl = /\/sign-in(\?|$)/

test('a protected page sends the visitor to sign-in, and back after signing in', async ({ page }) => {
    await page.goto('/members')
    await expect(page).toHaveURL(signInUrl)
    expect(new URL(page.url()).searchParams.get('redirectUrl')).toBe('/members')

    // Nothing is filled in, and nothing is offered that does not work.
    await expect(page.getByPlaceholder('Email')).toHaveValue('')
    await expect(page.getByPlaceholder('Password')).toHaveValue('')
    await expect(page.getByPlaceholder('Password')).toHaveAttribute('type', 'password')
    await expect(page.getByText(/sign up|forgot password|google|github/i)).toHaveCount(0)

    const user = account()
    await fillSignIn(page, user.email, user.password)
    await page.waitForURL('**/members')
    await expect(page.getByRole('textbox', { name: 'Search members' })).toBeVisible()
})

test('a wrong password is refused', async ({ page }) => {
    await page.goto('/sign-in')
    await fillSignIn(page, account('Librarian').email, 'not the password')
    await expect(page.getByText('Wrong email or password.')).toBeVisible()
    await expect(page).toHaveURL(signInUrl)

    await page.goto('/dashboard')
    await expect(page).toHaveURL(signInUrl)
})

test('signing out ends the session', async ({ page }) => {
    await signIn(page)
    await page.goto('/settings')
    await expect(page.getByRole('textbox', { name: 'Email Address' })).toHaveValue(account().email)
    await expect(page.getByTestId('database-status')).toHaveText('Connected')

    await page.locator('header .avatar').last().click()
    await page.getByText('Sign Out').click()
    await page.waitForURL(signInUrl)

    await page.goto('/settings')
    await expect(page).toHaveURL(signInUrl)
})

test('the browser never sees the refresh token', async ({ page }) => {
    await signIn(page)
    const session = await (await page.request.get('/api/auth/session')).text()
    expect(session).toContain('accessToken')
    expect(session).not.toContain('refreshToken')

    const cookies = await page.context().cookies()
    const sessionCookie = cookies.find((c) => c.name.startsWith('authjs.session-token'))
    expect(sessionCookie?.httpOnly).toBe(true)
    // The page itself carries no token.
    await page.goto('/dashboard')
    expect(await page.content()).not.toContain('accessToken')
})

test('a rejected, expired access token is replaced and the call repeated', async ({ page }) => {
    await signIn(page)
    let rejected = 0
    page.on('response', (r) => {
        if (r.url().startsWith(API) && r.status() === 401) rejected++
    })
    // Until the API has turned it down, the session hands out a token that has run out.
    await page.route('**/api/auth/session', async (route) => {
        const response = await route.fetch()
        if (rejected) return route.fulfill({ response })
        const session = await response.json()
        await route.fulfill({
            response,
            json: { ...session, accessToken: 'expired', accessExpires: Date.now() - 60_000 },
        })
    })

    const repeated = page.waitForResponse(
        (r) => r.url().startsWith(`${API}/members`) && r.request().method() === 'GET' && r.status() === 200,
    )
    await page.goto('/members')

    await repeated
    expect(rejected).toBeGreaterThan(0)
    await expect(page.getByRole('row').nth(1)).toBeVisible()
    await expect(page.getByText(/could not load/i)).toHaveCount(0)
    await expect(page).toHaveURL(/\/members$/)
})

test('the API refuses calls without a token', async () => {
    const anonymous = await playwrightRequest.newContext()
    for (const path of ['books', 'members', 'loans', 'settings/loan']) {
        expect((await anonymous.get(`${API}/${path}`)).status()).toBe(401)
    }
    expect((await anonymous.get(`${API}/health`)).status()).toBe(200)
    await anonymous.dispose()
})

test('a librarian without the permission cannot waive or change settings', async ({ page }) => {
    const librarian = await authorised(await apiToken('Librarian'))
    expect((await librarian.get(`${API}/fines`)).status()).toBe(200)
    expect((await librarian.post(`${API}/fines/1/waive`, { data: { reason: 'x' } })).status()).toBe(403)
    await librarian.dispose()

    await signIn(page, 'Librarian')
    await page.goto('/fines')
    await expect(page.getByRole('button', { name: /^Waive / })).toHaveCount(0)

    await page.goto('/settings')
    // Saves the values already there, and is refused all the same.
    await page.getByRole('button', { name: 'Save Settings' }).click()
    await expect(page.getByText('You do not have permission to do this.')).toBeVisible()
})

test('a book cover can be uploaded when signed in', async ({ page }) => {
    await signIn(page)
    await page.goto('/books/new')
    const png = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEUlEQVR4nGP8z8DAwMDAxAAGAA8IAQPHxdYHAAAAAElFTkSuQmCC',
        'base64',
    )
    await page
        .locator('input[type="file"][accept="image/*"]')
        .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: png })
    const uploaded = page.waitForResponse((r) => r.url().includes('/upload/image') && r.request().method() === 'POST')
    await page.getByRole('button', { name: 'Save Cover' }).click()
    const response = await uploaded
    expect(response.status()).toBe(200)
    const { url } = (await response.json()) as { url: string }
    expect(url).toMatch(/^\/images\/covers\/[\w-]+\.jpg$/)
    await expect(page.getByRole('img', { name: 'Book cover' })).toBeVisible()
    await rm(path.resolve(__dirname, '../../xlibrary-pro-backend/XlibraryPro.API/wwwroot', `.${url}`))
})

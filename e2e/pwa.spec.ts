import { expect } from '@playwright/test'
import { signIn, test } from './helpers'

test('the app can be installed without being signed in', async ({ page }) => {
    const get = async (url: string) => {
        const response = await page.request.get(url, { maxRedirects: 0 })
        expect(response.status(), url).toBe(200)
        return response
    }

    const manifest = await (await get('/manifest.webmanifest')).json()
    expect(manifest).toMatchObject({ name: 'XlibraryPro library', start_url: '/dashboard', display: 'standalone' })
    expect(manifest.icons.map((i: { purpose: string }) => i.purpose)).toContain('maskable')
    for (const { src, sizes } of manifest.icons as { src: string; sizes: string }[]) {
        const png = await (await get(src)).body()
        // Width and height sit at fixed places in a PNG header.
        expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, src).toBe(sizes)
    }

    const worker = await get('/sw.js')
    expect(worker.headers()['content-type']).toContain('javascript')
    expect(worker.headers()['cache-control']).toBe('no-cache')
    expect(await (await get('/offline.html')).text()).toContain('You are offline')

    await page.goto('/sign-in')
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest')
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)
})

test('pages carry the security headers', async ({ page }) => {
    const response = await page.goto('/sign-in')
    expect(response!.headers()).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'referrer-policy': 'strict-origin-when-cross-origin',
        // The book cover Camera button needs the camera; nothing needs the other two.
        'permissions-policy': 'camera=(self), microphone=(), geolocation=()',
    })
    expect(response!.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
})

test('the logo and sign-in art load', async ({ page }) => {
    await page.goto('/sign-in')
    await page.waitForLoadState('networkidle')
    const broken = await page.evaluate(() =>
        [...document.images]
            .filter((image) => image.offsetParent && image.naturalWidth === 0)
            .map((image) => image.src),
    )
    expect(broken).toEqual([])
})

// The computer may be shared: only build files, icons and the offline page are ever stored.
test('the service worker keeps nothing personal and shows the offline page', async ({ page, context }) => {
    await signIn(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
    for (const url of ['/members', '/loans', '/books']) {
        await page.goto(url)
        await page.waitForLoadState('networkidle')
    }
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBeTruthy()

    const stored = await page.evaluate(async () => {
        const urls: string[] = []
        for (const name of await caches.keys()) {
            const cache = await caches.open(name)
            urls.push(...(await cache.keys()).map((request) => request.url))
        }
        return urls
    })
    const paths = stored.map((url) => new URL(url))
    expect(paths.some((url) => url.pathname.startsWith('/_next/static/'))).toBeTruthy()
    expect(
        paths.filter(
            (url) =>
                url.origin !== 'http://localhost:3130' ||
                !/^\/(_next\/static\/|icons\/|offline\.html$)/.test(url.pathname),
        ),
    ).toEqual([])

    await context.setOffline(true)
    await page.goto('/members')
    await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible()
    await context.setOffline(false)
})

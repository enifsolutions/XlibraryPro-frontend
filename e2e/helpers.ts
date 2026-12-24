import { expect } from '@playwright/test'
import type { APIRequestContext, Page } from '@playwright/test'
import { signInUserData } from '../src/mock/data/authData'

export const API = 'http://localhost:5320/api'

export type Row = Record<string, string | number | boolean | null>

export async function get<T = Row[]>(request: APIRequestContext, path: string) {
    const response = await request.get(`${API}/${path}`)
    expect(response.ok()).toBeTruthy()
    return (await response.json()) as T
}

export async function signIn(page: Page) {
    const user = signInUserData[0]
    await page.goto('/sign-in')
    await page.getByPlaceholder('Email').fill(user.email)
    await page.getByPlaceholder('Password').fill(user.password)
    await page.getByRole('button', { name: 'Sign In', exact: true }).click()
    await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'))
}

export async function choose(page: Page, field: string, option: string) {
    await page.getByRole('combobox', { name: field, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
}

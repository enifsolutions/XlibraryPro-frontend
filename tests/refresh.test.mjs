// Unit test of the server-side token refresh (npm test). Node strips the TypeScript types.
import assert from 'node:assert/strict'
import test from 'node:test'
import { REFRESH_MARGIN_MS, refreshSession } from '../src/server/auth/refresh.ts'

const NOW = 1_000_000_000_000

const session = (msLeft) => ({
    sub: '1',
    name: 'Old Name',
    email: 'old@example.test',
    authority: ['books'],
    accessToken: 'access-1',
    accessExpires: NOW + msLeft,
    refreshToken: 'refresh-1',
})

/** A stand-in for the API that records what it was asked. */
const api = (result) => {
    const calls = []
    return {
        calls,
        refresh: async (refreshToken) => {
            calls.push(refreshToken)
            return result
        },
    }
}

const renewed = {
    kind: 'ok',
    auth: {
        accessToken: 'access-2',
        expiresIn: 900,
        refreshToken: 'refresh-2',
        user: { id: 1, name: 'New Name', email: 'new@example.test', role: 'Librarian', permissions: ['members'] },
    },
}

test('a token with time to spare is kept without a call', async () => {
    const stub = api(renewed)
    const token = session(REFRESH_MARGIN_MS + 1)

    assert.equal(await refreshSession(token, stub.refresh, NOW), token)
    assert.deepEqual(stub.calls, [])
})

test('a token about to expire is replaced, with the new rights and refresh token', async () => {
    for (const msLeft of [REFRESH_MARGIN_MS, 0, -5_000]) {
        const stub = api(renewed)

        const next = await refreshSession(session(msLeft), stub.refresh, NOW)

        assert.deepEqual(stub.calls, ['refresh-1'])
        assert.deepEqual(next, {
            sub: '1',
            name: 'New Name',
            email: 'new@example.test',
            authority: ['members'],
            accessToken: 'access-2',
            accessExpires: NOW + 900_000,
            refreshToken: 'refresh-2',
        })
    }
})

test('a refused refresh token ends the session', async () => {
    assert.equal(await refreshSession(session(0), api({ kind: 'refused' }).refresh, NOW), null)
})

test('an unreachable API keeps the session for another try', async () => {
    const token = session(0)

    assert.equal(await refreshSession(token, api({ kind: 'unavailable' }).refresh, NOW), token)
})

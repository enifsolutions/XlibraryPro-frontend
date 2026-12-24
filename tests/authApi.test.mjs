// Unit test of how the sign-in call reads the API's answer (npm test).
import assert from 'node:assert/strict'
import test from 'node:test'
import { apiLogin } from '../src/server/auth/authApi.ts'

test('each refusal of the API has its own kind', async (t) => {
    for (const [status, kind] of [[401, 'refused'], [429, 'limited'], [500, 'unavailable']]) {
        t.mock.method(globalThis, 'fetch', async () => new Response(null, { status }))
        assert.deepEqual(await apiLogin('a@example.test', 'x'), { kind }, `${status}`)
    }
})

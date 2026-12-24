// The server-side token refresh of src/auth.ts. Only type imports, so that `node --test` can
// load this file on its own (tests/refresh.test.mjs).
import type { JWT } from 'next-auth/jwt'
import type { ApiAuthResult } from './authApi'

/** An access token with less than this left is replaced. */
export const REFRESH_MARGIN_MS = 60_000

/**
 * The token to keep in the session cookie. Null ends the session: the refresh token was
 * refused (signed out, deactivated or expired). When the API cannot be reached, the old
 * token is kept so that a later request can try again.
 */
export async function refreshSession(
    token: JWT,
    refresh: (refreshToken: string) => Promise<ApiAuthResult>,
    now: number = Date.now(),
): Promise<JWT | null> {
    if (token.accessExpires - now > REFRESH_MARGIN_MS) return token

    const result = await refresh(token.refreshToken)
    if (result.kind === 'refused') return null
    if (result.kind !== 'ok') return token

    const { user, accessToken, expiresIn, refreshToken } = result.auth
    return {
        ...token,
        name: user.name,
        email: user.email,
        authority: user.permissions,
        accessToken,
        accessExpires: now + expiresIn * 1000,
        refreshToken,
    }
}

import NextAuth from 'next-auth'
import type { NextAuthConfig, Session } from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import appConfig from '@/configs/app.config'
import authConfig from '@/configs/auth.config'
import { apiLogout, apiRefresh } from '@/server/auth/authApi'

const config: NextAuthConfig = {
    pages: {
        signIn: appConfig.unAuthenticatedEntryPath,
        error: appConfig.unAuthenticatedEntryPath,
    },
    ...authConfig,
}

/** For server components and actions. Never refreshes: they cannot always save the cookie. */
export const { signIn, auth } = NextAuth(config)

/**
 * For /api/auth/*. GET /api/auth/session is the one place where tokens are refreshed,
 * because there the new refresh token is always saved in the cookie.
 */
export const { handlers } = NextAuth({
    ...config,
    callbacks: {
        async jwt(params) {
            const token = (await authConfig.callbacks.jwt(params)) as JWT
            if (params.user || token.accessExpires - Date.now() > 60_000) {
                return token
            }
            const result = await apiRefresh(token.refreshToken)
            // Refused means signed out, deactivated or expired: the session ends.
            if (result.kind === 'refused') return null
            if (result.kind === 'unavailable') return token
            const { user, accessToken, expiresIn, refreshToken } = result.auth
            return {
                ...token,
                name: user.name,
                email: user.email,
                authority: user.permissions,
                accessToken,
                accessExpires: Date.now() + expiresIn * 1000,
                refreshToken,
            }
        },
        async session(params) {
            const session = (await authConfig.callbacks.session(
                params,
            )) as unknown as Session
            const { token } = params as { token: JWT }
            return {
                ...session,
                accessToken: token.accessToken,
                accessExpires: token.accessExpires,
            }
        },
    },
    events: {
        async signOut(message) {
            const token = 'token' in message ? message.token : null
            if (!token?.refreshToken) return
            let { accessToken, refreshToken } = token
            // Signing out needs a valid access token.
            if (token.accessExpires - Date.now() < 10_000) {
                const result = await apiRefresh(refreshToken)
                if (result.kind !== 'ok') return
                ;({ accessToken, refreshToken } = result.auth)
            }
            await apiLogout(accessToken, refreshToken)
        },
    },
})

import { CredentialsSignin } from 'next-auth'
import type { NextAuthConfig } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { apiLogin } from '@/server/auth/authApi'

/** A web session lasts as long as the API's refresh token. */
export const SESSION_SECONDS = 7 * 24 * 60 * 60

class TooManyAttempts extends CredentialsSignin {
    code = 'rate_limited'
}

export default {
    session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
    providers: [
        Credentials({
            async authorize(credentials) {
                const result = await apiLogin(
                    String(credentials?.email ?? ''),
                    String(credentials?.password ?? ''),
                )
                if (result.kind === 'unavailable') {
                    throw new Error('The sign-in service is not available')
                }
                if (result.kind === 'limited') {
                    throw new TooManyAttempts()
                }
                if (result.kind === 'refused') {
                    return null
                }
                const { user, accessToken, expiresIn, refreshToken } =
                    result.auth
                return {
                    id: String(user.id),
                    name: user.name,
                    email: user.email,
                    authority: user.permissions,
                    accessToken,
                    accessExpires: Date.now() + expiresIn * 1000,
                    refreshToken,
                }
            },
        }),
    ],
    callbacks: {
        // Keeps what the sign-in returned in the encrypted, httpOnly session cookie.
        async jwt({ token, user }) {
            if (user) {
                token.authority = user.authority
                token.accessToken = user.accessToken
                token.accessExpires = user.accessExpires
                token.refreshToken = user.refreshToken
            }
            return token
        },
        // No tokens here: this session is also written into pages.
        async session({ session, token }) {
            return {
                ...session,
                user: {
                    ...session.user,
                    id: token.sub,
                    authority: token.authority,
                },
            }
        },
    },
} satisfies NextAuthConfig

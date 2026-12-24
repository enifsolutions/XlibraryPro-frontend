import { getToken } from 'next-auth/jwt'
import type { NextRequest } from 'next/server'
import { authRoutes as _authRoutes } from '@/configs/routes.config'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'
import appConfig from '@/configs/app.config'

const authRoutes = Object.keys(_authRoutes)

// Every page needs a signed-in librarian except the sign-in page. This only reads the cookie:
// rewriting it here could put back a refresh token that has already been replaced.
export default async function proxy(req: NextRequest) {
    const { nextUrl } = req
    const token = await getToken({
        req,
        secret: process.env.AUTH_SECRET,
        secureCookie: req.cookies
            .getAll()
            .some((c) => c.name.startsWith('__Secure-authjs.session-token')),
    })
    const isSignedIn = !!token?.refreshToken

    if (authRoutes.includes(nextUrl.pathname)) {
        if (isSignedIn) {
            return Response.redirect(
                new URL(appConfig.authenticatedEntryPath, nextUrl),
            )
        }
        return
    }

    if (!isSignedIn) {
        const signInUrl = new URL(appConfig.unAuthenticatedEntryPath, nextUrl)
        signInUrl.searchParams.set(
            REDIRECT_URL_KEY,
            nextUrl.pathname + nextUrl.search,
        )
        return Response.redirect(signInUrl)
    }
}

export const config = {
    // Not /api/auth: those routes read and write the session cookie themselves.
    matcher: ['/((?!api/auth|_next|.+\\.[\\w]+$).*)', '/'],
}

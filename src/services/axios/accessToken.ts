import { getSession, signOut } from 'next-auth/react'
import appConfig from '@/configs/app.config'
import { REDIRECT_URL_KEY } from '@/constants/app.constant'

type AccessToken = { value: string; expires: number }

let cached: AccessToken | null = null
let pending: Promise<AccessToken | null> | null = null

// One request at a time: parallel API calls share it, so the refresh token is rotated once.
const load = () => {
    pending ??= getSession({ broadcast: false })
        .then((session) =>
            session?.accessToken
                ? {
                      value: session.accessToken,
                      expires: session.accessExpires ?? 0,
                  }
                : null,
        )
        .finally(() => {
            pending = null
        })
    return pending
}

const goToSignIn = () => {
    const from = window.location.pathname + window.location.search
    window.location.assign(
        `${appConfig.unAuthenticatedEntryPath}?${REDIRECT_URL_KEY}=${encodeURIComponent(from)}`,
    )
}

export const clearAccessToken = () => {
    cached = null
}

/** A token for the API, or null after sending the librarian to the sign-in page. */
export const getAccessToken = async (rejected?: string) => {
    if (
        cached &&
        cached.value !== rejected &&
        cached.expires - Date.now() > 30_000
    ) {
        return cached.value
    }
    cached = await load()
    if (!cached) {
        goToSignIn()
        return null
    }
    return cached.value
}

/** The API turned down a token that has not expired: the session is of no use. */
export const endSessionIfStillValid = async (rejected: string) => {
    if (cached?.value === rejected && cached.expires > Date.now()) {
        clearAccessToken()
        await signOut({ redirectTo: appConfig.unAuthenticatedEntryPath })
    }
}

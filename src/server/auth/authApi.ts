// Calls to the API's sign-in endpoints. Server side only: the refresh token never reaches the browser.

export type ApiAuth = {
    accessToken: string
    /** Lifetime of the access token in seconds. */
    expiresIn: number
    refreshToken: string
    user: {
        id: number
        name: string
        email: string
        role: string | null
        permissions: string[]
    }
}

export type ApiAuthResult =
    | { kind: 'ok'; auth: ApiAuth }
    | { kind: 'refused' }
    | { kind: 'limited' }
    | { kind: 'unavailable' }

const post = (path: string, body: object, accessToken?: string) =>
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/${path}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: AbortSignal.timeout(15_000),
    })

const signInCall = async (path: string, body: object): Promise<ApiAuthResult> => {
    try {
        const response = await post(path, body)
        if (response.ok) {
            return { kind: 'ok', auth: (await response.json()) as ApiAuth }
        }
        if (response.status === 429) return { kind: 'limited' }
        return { kind: response.status === 401 ? 'refused' : 'unavailable' }
    } catch {
        return { kind: 'unavailable' }
    }
}

export const apiLogin = (email: string, password: string) =>
    signInCall('login', { email, password })

export const apiRefresh = (refreshToken: string) =>
    signInCall('refresh', { refreshToken })

export const apiLogout = async (accessToken: string, refreshToken: string) => {
    try {
        await post('logout', { refreshToken }, accessToken)
    } catch {
        // The web session ends anyway; the refresh token runs out on its own.
    }
}

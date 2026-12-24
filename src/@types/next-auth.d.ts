import { DefaultSession, DefaultUser } from 'next-auth'
import { DefaultJWT } from 'next-auth/jwt'

declare module 'next-auth' {
    interface Session {
        user: {
            id: string
            /** The librarian's permissions: books, members, waive, staff. */
            authority: string[]
        } & DefaultSession['user']
        /** Only in the answer of /api/auth/session, for calls to the API. */
        accessToken?: string
        accessExpires?: number
    }

    interface User extends DefaultUser {
        authority: string[]
        accessToken: string
        accessExpires: number
        refreshToken: string
    }
}

declare module 'next-auth/jwt' {
    interface JWT extends DefaultJWT {
        authority: string[]
        accessToken: string
        accessExpires: number
        refreshToken: string
    }
}

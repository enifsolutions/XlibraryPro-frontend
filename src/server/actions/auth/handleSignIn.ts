'use server'

import { signIn } from '@/auth'
import appConfig from '@/configs/app.config'
import { AuthError, CredentialsSignin } from 'next-auth'
import type { SignInCredential } from '@/@types/auth'

export const onSignInWithCredentials = async (
    { email, password }: SignInCredential,
    callbackUrl?: string,
) => {
    try {
        await signIn('credentials', {
            email,
            password,
            redirectTo: callbackUrl || appConfig.authenticatedEntryPath,
        })
    } catch (error) {
        if (error instanceof AuthError) {
            /** Customize error message based on AuthError */
            switch (error.type) {
                case 'CredentialsSignin':
                    if ((error as CredentialsSignin).code === 'rate_limited') {
                        return {
                            error: 'Too many sign-in attempts. Wait a minute, then try again.',
                        }
                    }
                    return {
                        error: 'Wrong email or password. After 5 wrong tries the account is locked for 15 minutes.',
                    }
                default:
                    return {
                        error: 'Sign-in is not available. Try again shortly.',
                    }
            }
        }
        throw error
    }
}

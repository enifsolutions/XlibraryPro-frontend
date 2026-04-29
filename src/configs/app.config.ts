// src/configs/app.config.ts

const appConfig = {
    apiPrefix: '/api',
    authenticatedEntryPath: '/dashboard',
    unAuthenticatedEntryPath: '/sign-in',
    locale: 'en',
    accessTokenPersistStrategy: 'cookie',  // 'localStorage' | 'sessionStorage' | 'cookie'
}

export default appConfig
import { auth } from '@/auth'
import AuthProvider from '@/components/auth/AuthProvider'
import ThemeProvider from '@/components/template/Theme/ThemeProvider'
import pageMetaConfig from '@/configs/page-meta.config'
import NavigationProvider from '@/components/template/Navigation/NavigationProvider'
import { getNavigation } from '@/server/actions/navigation/getNavigation'
import { getTheme } from '@/server/actions/theme'
import type { ReactNode } from 'react'
import type { Viewport } from 'next'
import '@/assets/styles/app.css'
import QueryProvider from '@/components/providers/QueryProvider'
import ServiceWorker from '@/components/providers/ServiceWorker'

export const metadata = {
    ...pageMetaConfig,
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    themeColor: '#2a85ff',
}

export default async function RootLayout({
    children,
}: Readonly<{
    children: ReactNode
}>) {
    const session = await auth()

    const navigationTree = await getNavigation()

    const theme = await getTheme()

    return (
        <AuthProvider session={session}>
            <html
                className={theme.mode === 'dark' ? 'dark' : 'light'}
                dir={theme.direction}
                suppressHydrationWarning
            >
                <body suppressHydrationWarning>
                    <ServiceWorker />
                    <ThemeProvider theme={theme}>
                        <NavigationProvider navigationTree={navigationTree}>
                            <QueryProvider>          {/* ← add */}
                                {children}
                            </QueryProvider>         {/* ← add */}
                        </NavigationProvider>
                    </ThemeProvider>
                </body>
            </html>
        </AuthProvider>
    )
}

import type { MetadataRoute } from 'next'
import { APP_NAME } from '@/constants/app.constant'

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: '/',
        name: `${APP_NAME} library`,
        short_name: APP_NAME,
        description: 'School library system for librarians',
        start_url: '/dashboard',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#2a85ff',
        icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
    }
}

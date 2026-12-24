'use client'

import { useEffect } from 'react'

/** Registers public/sw.js. Not in development, where it would hold on to old build files. */
const ServiceWorker = () => {
    useEffect(() => {
        if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
            navigator.serviceWorker
                .register('/sw.js', { scope: '/', updateViaCache: 'none' })
                // The app works without it.
                .catch(() => {})
        }
    }, [])

    return null
}

export default ServiceWorker

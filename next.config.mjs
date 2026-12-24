import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

// The content security policy only limits framing, plugins, <base> and form targets. It says
// nothing about scripts or styles, so it cannot break the app.
const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
    {
        key: 'Content-Security-Policy',
        value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
    },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
    poweredByHeader: false,
    async headers() {
        return [
            { source: '/:path*', headers: securityHeaders },
            // A new service worker must be picked up at once.
            { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
        ];
    },
};

export default withNextIntl(nextConfig);

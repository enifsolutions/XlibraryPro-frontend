// Origin of the API server (NEXT_PUBLIC_API_URL without its trailing /api).
// Uploaded files are served from the origin, not from under /api.
const apiOrigin = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/api\/?$/, '')

export default apiOrigin

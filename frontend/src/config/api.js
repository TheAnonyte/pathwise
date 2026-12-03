const rawBaseUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

/**
 * Build a full backend API URL.
 * Uses VITE_API_URL when configured; otherwise defaults to relative '/api/...'
 * so Vite's dev proxy forwards requests to http://localhost:8000.
 */
export function apiUrl(path) {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    return `${rawBaseUrl}${normalizedPath}`
}

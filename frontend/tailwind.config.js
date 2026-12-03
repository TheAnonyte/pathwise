/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'paper': 'var(--bg)',
                'surface': 'var(--surface)',
                'surface-muted': 'var(--surface-muted)',
                'rule': 'var(--border)',
                'ink': 'var(--text)',
                'ink-muted': 'var(--text-muted)',
                'accent': 'var(--accent)',
                'accent-hover': 'var(--accent-hover)',
                'status-pass': 'var(--status-pass)',
                'status-warn': 'var(--status-warn)',
            },
            fontFamily: {
                display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
                sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
                mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
            },
            borderRadius: {
                'editorial': '6px',
                'editorial-lg': '10px',
            },
        },
    },
    plugins: [],
}

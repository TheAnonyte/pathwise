/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // Obsidian + Solar Emerald + Electric Amber + Sky Cobalt theme
                'neon-cyan': '#10b981',   // Mapped to Solar Emerald for cohesive primary accent
                'neon-purple': '#f59e0b', // Mapped to Electric Amber for XP/Rank/Quest accents
                'neon-pink': '#38bdf8',   // Mapped to Sky Cobalt for secondary highlights
                'brand-emerald': '#10b981',
                'brand-amber': '#f59e0b',
                'brand-sky': '#38bdf8',
                'brand-rose': '#fb7185',
                'dark-bg': '#070b12',
                'dark-card': '#0f1724',
                'dark-elevated': '#162032',
                'dark-border': '#223049',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            animation: {
                'glow': 'glow 2.4s ease-in-out infinite alternate',
                'float': 'float 4s ease-in-out infinite',
            },
            keyframes: {
                glow: {
                    '0%': { boxShadow: '0 0 8px rgba(16, 185, 129, 0.35)' },
                    '100%': { boxShadow: '0 0 20px rgba(16, 185, 129, 0.6), 0 0 32px rgba(245, 158, 11, 0.2)' },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-10px)' },
                },
            },
        },
    },
    plugins: [],
}

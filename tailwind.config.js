/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{vue,js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            boxShadow: {
                'custom': '0 0px 2px -1px rgba(0, 0, 0, 0.1), 0 -2px 0px -1px rgba(0, 0, 0, 0.06)',
            },
            colors: {
                primary: {
                    DEFAULT: '#5861FE',
                    50: '#EAF2FF',
                    100: '#D8E8FF',
                    200: '#B7D5FF',
                    300: '#86B7FF',
                    400: '#3F8CFF',
                    500: '#2563EB',
                    600: '#1E4ED4',
                    700: '#183EA6',
                    800: '#122E78',
                    900: '#0B1F4A',
                },
                secondary: '#6B7280',
                accent: '#F59E0B',
                success: '#16A34A',
                danger: '#DC2626',
                warning: '#D97706',
                info: '#0EA5E9',
                'slate-blue': '#364756',
            },
            width: {
                '128': '32rem',
                '144': '36rem',
                '160': '40rem',
                '192': '48rem',
                '256': '64rem',
            },
        },
    },
    plugins: [],
}

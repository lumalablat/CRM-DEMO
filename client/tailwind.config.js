/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Nueva paleta de colores moderna
        'lavender': '#C6ADD5',
        'purple-gray': '#80759C',
        'turquoise-light': '#82C3CA',
        'turquoise-medium': '#43959C',
        'dark-teal': '#26595B',
        
        // Colores semánticos
        primary: '#43959C',
        'primary-hover': '#82C3CA',
        secondary: '#80759C',
        accent: '#C6ADD5',
        
        // Compatibilidad
        lime: '#CCFF26',
        'dark-gray': '#1D1D1B',
        'light-gray': '#CCD0CF',
      },
      fontFamily: {
        'inter': ['Inter', 'sans-serif'],
        'title': ['Inter', 'sans-serif'],
        'subtitle': ['Inter', 'sans-serif'],
        'body': ['Inter', 'sans-serif'],
      },
      fontWeight: {
        'title': '900', // Black
        'subtitle': '600', // Semibold
        'body': '400', // Regular
      },
    },
  },
  plugins: [],
}

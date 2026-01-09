import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
  	extend: {
  		colors: {
  			background: 'var(--background)',
  			foreground: 'var(--foreground)',
  			card: {
  				DEFAULT: 'var(--card)',
  				foreground: 'var(--card-foreground)'
  			},
  			popover: {
  				DEFAULT: 'var(--popover)',
  				foreground: 'var(--popover-foreground)'
  			},
  			primary: {
  				DEFAULT: 'var(--primary)',
  				foreground: 'var(--primary-foreground)',
  				light: 'var(--primary-light)',
  				lighter: 'var(--primary-lighter)',
  				dark: 'var(--primary-dark)',
  				darker: 'var(--primary-darker)'
  			},
  			secondary: {
  				DEFAULT: 'var(--secondary)',
  				foreground: 'var(--secondary-foreground)',
  				light: 'var(--secondary-light)',
  				lighter: 'var(--secondary-lighter)',
  				dark: 'var(--secondary-dark)',
  				darker: 'var(--secondary-darker)'
  			},
  			muted: {
  				DEFAULT: 'var(--muted)',
  				foreground: 'var(--muted-foreground)'
  			},
  			accent: {
  				DEFAULT: 'var(--accent)',
  				foreground: 'var(--accent-foreground)'
  			},
  			destructive: {
  				DEFAULT: 'var(--destructive)',
  				foreground: 'var(--destructive-foreground)'
  			},
  			border: 'var(--border)',
  			input: 'var(--input)',
  			ring: 'var(--ring)'
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
		keyframes: {
			'accordion-down': {
				from: {
					height: '0'
				},
				to: {
					height: 'var(--radix-accordion-content-height)'
				}
			},
			'accordion-up': {
				from: {
					height: 'var(--radix-accordion-content-height)'
				},
				to: {
					height: '0'
				}
			},
			float: {
				'0%, 100%': { transform: 'translateY(0)' },
				'50%': { transform: 'translateY(-10px)' }
			},
			scan: {
				'0%': { transform: 'translateY(-20px)', opacity: '0' },
				'20%': { opacity: '1' },
				'80%': { opacity: '1' },
				'100%': { transform: 'translateY(60px)', opacity: '0' }
			},
			grow: {
				'0%': { transform: 'scaleY(0)' },
				'100%': { transform: 'scaleY(1)' }
			},
			write: {
				'0%': { strokeDasharray: '0, 50', strokeDashoffset: '0' },
				'50%': { strokeDasharray: '50, 0', strokeDashoffset: '0' },
				'100%': { strokeDasharray: '50, 0', strokeDashoffset: '0' }
			},
			ring: {
				'0%, 100%': { transform: 'rotate(0deg)' },
				'10%': { transform: 'rotate(10deg)' },
				'20%': { transform: 'rotate(-10deg)' },
				'30%': { transform: 'rotate(6deg)' },
				'40%': { transform: 'rotate(-6deg)' },
				'50%': { transform: 'rotate(0deg)' }
			},
			draw: {
				'0%': { strokeDasharray: '0, 100' },
				'100%': { strokeDasharray: '100, 0' }
			},
			fadeIn: {
				'0%': { opacity: '0' },
				'100%': { opacity: '1' }
			}
		},
		animation: {
			'accordion-down': 'accordion-down 0.2s ease-out',
			'accordion-up': 'accordion-up 0.2s ease-out',
			'float': 'float 6s ease-in-out infinite',
			'float-delayed': 'float 6s ease-in-out 3s infinite',
			'scan': 'scan 4s cubic-bezier(0.4, 0, 0.2, 1) infinite',
			'spin-slow': 'spin 12s linear infinite',
			'grow': 'grow 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
			'write': 'write 3s ease-in-out infinite',
			'ring': 'ring 3s ease-in-out infinite',
			'draw': 'draw 1.5s ease-out forwards',
			'fade-in': 'fadeIn 0.5s ease-out forwards'
		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;

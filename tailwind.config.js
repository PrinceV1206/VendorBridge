/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Plus Jakarta Sans', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: {
          primary:   '#09090B',
          secondary: '#0C0C0F',
          tertiary:  '#111115',
          elevated:  '#18181B',
          hover:     '#1C1C21',
        },
        surface: {
          DEFAULT:  'rgba(255,255,255,0.03)',
          hover:    'rgba(255,255,255,0.055)',
          active:   'rgba(255,255,255,0.08)',
          border:   'rgba(255,255,255,0.08)',
          'border-strong': 'rgba(255,255,255,0.15)',
        },
        brand: {
          DEFAULT:  '#6366F1',
          hover:    '#4F46E5',
          light:    '#818CF8',
          glow:     'rgba(99,102,241,0.25)',
          subtle:   'rgba(99,102,241,0.1)',
        },
        violet: {
          DEFAULT:  '#8B5CF6',
          glow:     'rgba(139,92,246,0.2)',
        },
        success:  { DEFAULT: '#10B981', subtle: 'rgba(16,185,129,0.1)', glow: 'rgba(16,185,129,0.2)' },
        warning:  { DEFAULT: '#F59E0B', subtle: 'rgba(245,158,11,0.1)',  glow: 'rgba(245,158,11,0.2)'  },
        danger:   { DEFAULT: '#EF4444', subtle: 'rgba(239,68,68,0.1)',   glow: 'rgba(239,68,68,0.2)'   },
        info:     { DEFAULT: '#3B82F6', subtle: 'rgba(59,130,246,0.1)',  glow: 'rgba(59,130,246,0.2)'  },
        text: {
          primary:   '#EDEDED',
          secondary: '#888888',
          muted:     '#555555',
          disabled:  '#3A3A3A',
          inverse:   '#09090B',
        },
      },
      borderRadius: {
        'card':   '14px',
        'badge':  '6px',
        'btn':    '8px',
        'input':  '8px',
        'modal':  '16px',
      },
      boxShadow: {
        'card':       '0 1px 3px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)',
        'card-hover': '0 4px 20px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)',
        'glow-accent':'0 0 30px rgba(99,102,241,0.25), 0 0 60px rgba(99,102,241,0.1)',
        'glow-success':'0 0 20px rgba(16,185,129,0.25)',
        'glow-danger': '0 0 20px rgba(239,68,68,0.25)',
        'btn-primary': '0 0 0 1px rgba(99,102,241,0.5), 0 2px 8px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
        'input-focus': '0 0 0 2px rgba(99,102,241,0.4)',
        'modal':       '0 25px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.06)',
        'dropdown':    '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.07)',
      },
      animation: {
        'glow-pulse':   'glow-pulse 3s ease-in-out infinite',
        'float':        'float 6s ease-in-out infinite',
        'shimmer':      'shimmer 1.8s linear infinite',
        'fade-in':      'fade-in 0.3s ease forwards',
        'slide-up':     'slide-up 0.3s ease forwards',
        'scale-in':     'scale-in 0.2s ease forwards',
      },
      keyframes: {
        'glow-pulse': {
          '0%, 100%': { opacity: '0.6' },
          '50%':      { opacity: '1'   },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-6px)' },
        },
        'shimmer': {
          '0%':   { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0'  },
        },
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)'    },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to:   { opacity: '1', transform: 'scale(1)'    },
        },
      },
      backgroundImage: {
        'gradient-accent':  'linear-gradient(135deg, #6366F1, #8B5CF6)',
        'gradient-radial-accent': 'radial-gradient(ellipse at top, rgba(99,102,241,0.15) 0%, transparent 60%)',
        'gradient-radial-violet': 'radial-gradient(ellipse at bottom right, rgba(139,92,246,0.1) 0%, transparent 50%)',
        'mesh-dark':        'radial-gradient(at 40% 20%, rgba(99,102,241,0.07) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(139,92,246,0.05) 0px, transparent 50%)',
      },
      transitionTimingFunction: {
        'premium': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      transitionDuration: {
        'fast':   '150ms',
        'normal': '200ms',
        'slow':   '350ms',
      },
    },
  },
  plugins: [],
};

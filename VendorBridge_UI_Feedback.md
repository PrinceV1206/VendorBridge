# VendorBridge — Premium UI/UX Implementation Feedback
**For:** Anti-Gravity (Vibe Coding Tool)
**Status:** Detailed Feedback + Upgraded Instructions
**Goal:** Transform generic AI UI → Premium Linear/Stripe/Vercel-tier product

---

## OVERVIEW: What's Wrong With the Current Plan

The anti-gravity plan is a good starting point but has **5 critical gaps** that will still make the result look like generic AI output:

1. **Pure black (#000000) is a trap** — it creates harsh contrast and makes glassmorphism look cheap. Real premium apps (Linear, Vercel) use near-black with a slight warm or cool tint.
2. **Typography plan is incomplete** — switching fonts alone won't fix a generic UI. Weight hierarchy, letter-spacing, and line-height rules are what actually make it feel premium.
3. **Glassmorphism needs a gradient background to work** — frosted glass on a flat black background looks like a broken card, not a premium effect.
4. **Micro-animations listed are too generic** — "translate-y-1px on hover" is not enough. The difference between premium and generic is the *states* in between (focus rings, pressed states, skeleton specificity, scroll behaviors).
5. **No component-level specifications** — changing colors and fonts without redoing the actual component anatomy (tables, badges, inputs, sidebars) will still look generic.

---

## SECTION A — ANSWERS TO THE OPEN QUESTIONS

Before giving instructions to anti-gravity, answer these:

**Q1: Pure "Deep Dark" aesthetic?**
→ **YES, but NOT pure black.** Use `#09090B` (Zinc-950) as the base — this is what Linear, Vercel, and Raycast actually use. It reads as "black" to the eye but avoids the harsh glare of true `#000`. Keep it.

**Q2: Primary color — Indigo or Violet?**
→ **Use an Indigo-to-Violet gradient as the accent system, not a single flat color.** Primary actions use Indigo `#6366F1`. Gradient highlight states use `from-indigo-500 to-violet-500`. This is richer than a single color and matches the Linear/Stripe aesthetic exactly.

**Q3: Light mode later or dark mode only now?**
→ **Dark mode only for hackathon.** Build a `data-theme="dark"` attribute on `<html>` so a light mode toggle can be added later with zero refactoring. Do not wire light mode now — it will dilute the dark mode quality.

---

## SECTION B — UPGRADED IMPLEMENTATION INSTRUCTIONS

Paste each of these sections directly into anti-gravity as sequential prompts.

---

### PROMPT B-1: Foundation — `index.html` + Fonts

```
Modify index.html with the following changes:

1. Replace the current Google Fonts import with this exact link tag:
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">

Font roles:
- Plus Jakarta Sans → All headings (h1–h4), page titles, KPI numbers, nav items
- Inter → Body text, table data, form labels, description text
- JetBrains Mono → PO numbers, invoice numbers, GST numbers, reference IDs (monospace data)

2. Add to the <html> tag: data-theme="dark"

3. Add to <body>:
  style="background-color: #09090B; color: #EDEDED;"

4. Add this <meta> tag for color scheme:
  <meta name="color-scheme" content="dark">
```

---

### PROMPT B-2: `tailwind.config.js` — Complete Overhaul

```
Replace the entire tailwind.config.js theme section with this:

theme: {
  extend: {
    fontFamily: {
      display: ['Plus Jakarta Sans', 'sans-serif'],
      sans: ['Inter', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    colors: {
      // Base backgrounds (NOT pure black — zinc-950 tinted)
      bg: {
        primary:   '#09090B',   // main page background
        secondary: '#0C0C0F',   // sidebar background
        tertiary:  '#111115',   // elevated cards
        elevated:  '#18181B',   // modals, dropdowns
        hover:     '#1C1C21',   // hover states on list items
      },
      // Surfaces (glassmorphism ready)
      surface: {
        DEFAULT:  'rgba(255,255,255,0.03)',
        hover:    'rgba(255,255,255,0.055)',
        active:   'rgba(255,255,255,0.08)',
        border:   'rgba(255,255,255,0.08)',
        'border-strong': 'rgba(255,255,255,0.15)',
      },
      // Brand accent — Indigo/Violet system
      accent: {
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
      // Semantic colors
      success:  { DEFAULT: '#10B981', subtle: 'rgba(16,185,129,0.1)', glow: 'rgba(16,185,129,0.2)' },
      warning:  { DEFAULT: '#F59E0B', subtle: 'rgba(245,158,11,0.1)',  glow: 'rgba(245,158,11,0.2)'  },
      danger:   { DEFAULT: '#EF4444', subtle: 'rgba(239,68,68,0.1)',   glow: 'rgba(239,68,68,0.2)'   },
      info:     { DEFAULT: '#3B82F6', subtle: 'rgba(59,130,246,0.1)',  glow: 'rgba(59,130,246,0.2)'  },
      // Text hierarchy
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
```

---

### PROMPT B-3: `src/index.css` — Full Global CSS Rewrite

```
Rewrite src/index.css completely with the following:

@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

/* ============================================================
   GLOBAL RESET & BASE
   ============================================================ */
*, *::before, *::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

body {
  background-color: #09090B;
  color: #EDEDED;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  line-height: 1.5;
  min-height: 100vh;
  /* Subtle ambient mesh — gives depth to otherwise flat dark background */
  background-image: 
    radial-gradient(ellipse at 20% 0%, rgba(99,102,241,0.06) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(139,92,246,0.04) 0%, transparent 50%);
  background-attachment: fixed;
}

/* ============================================================
   TYPOGRAPHY SYSTEM
   ============================================================ */

/* Page titles, section headings */
h1, h2, h3 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  letter-spacing: -0.03em;
  line-height: 1.2;
  color: #EDEDED;
}

/* Sub-headings, card titles */
h4, h5, h6 {
  font-family: 'Plus Jakarta Sans', sans-serif;
  letter-spacing: -0.02em;
  line-height: 1.3;
}

h1 { font-size: 2rem;   font-weight: 700; }
h2 { font-size: 1.5rem; font-weight: 600; }
h3 { font-size: 1.25rem;font-weight: 600; }
h4 { font-size: 1rem;   font-weight: 600; }

/* Large KPI numbers on dashboard */
.text-kpi {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 2rem;
  font-weight: 700;
  letter-spacing: -0.04em;
  color: #EDEDED;
}

/* Reference IDs (PO numbers, RFQ#, INV#) */
.text-ref {
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 500;
  color: #888888;
  letter-spacing: 0.02em;
}

/* Table data text */
.text-data {
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 400;
  color: #EDEDED;
}

/* Gradient text — for hero elements */
.text-gradient {
  background: linear-gradient(135deg, #6366F1, #8B5CF6, #A78BFA);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ============================================================
   CARD & SURFACE SYSTEM
   ============================================================ */

/* Standard card — use for most containers */
.card {
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 14px;
  transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1);
}

.card:hover {
  background: rgba(255,255,255,0.045);
  border-color: rgba(255,255,255,0.10);
  box-shadow: 0 4px 24px rgba(0,0,0,0.4);
}

/* Glassmorphism card — for overlaid panels, modals, headers */
.glass {
  background: rgba(9,9,11,0.75);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 14px;
}

/* Accent card — for highlighted/active states */
.card-accent {
  background: rgba(99,102,241,0.08);
  border: 1px solid rgba(99,102,241,0.2);
  border-radius: 14px;
}

/* Danger card */
.card-danger {
  background: rgba(239,68,68,0.06);
  border: 1px solid rgba(239,68,68,0.15);
  border-radius: 14px;
}

/* ============================================================
   BUTTON SYSTEM
   ============================================================ */

/* Primary action button */
.btn-primary {
  background: linear-gradient(135deg, #6366F1, #7C3AED);
  color: #FFFFFF;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.01em;
  padding: 8px 16px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  box-shadow: 0 0 0 1px rgba(99,102,241,0.5), 0 2px 8px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1);
  transition: all 150ms cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  overflow: hidden;
}

.btn-primary::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.1), transparent);
  opacity: 0;
  transition: opacity 150ms ease;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 0 0 1px rgba(99,102,241,0.7), 0 4px 16px rgba(99,102,241,0.4), 0 0 40px rgba(99,102,241,0.15), inset 0 1px 0 rgba(255,255,255,0.15);
}

.btn-primary:hover::before {
  opacity: 1;
}

.btn-primary:active {
  transform: translateY(0) scale(0.98);
  box-shadow: 0 0 0 1px rgba(99,102,241,0.4), 0 1px 4px rgba(99,102,241,0.3), inset 0 2px 4px rgba(0,0,0,0.3);
}

/* Secondary / outline button */
.btn-secondary {
  background: transparent;
  color: #EDEDED;
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.12);
  cursor: pointer;
  transition: all 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.btn-secondary:hover {
  background: rgba(255,255,255,0.05);
  border-color: rgba(255,255,255,0.2);
  transform: translateY(-1px);
}

.btn-secondary:active {
  transform: scale(0.98);
  background: rgba(255,255,255,0.03);
}

/* Ghost button (no border) */
.btn-ghost {
  background: transparent;
  color: #888888;
  font-size: 13px;
  font-weight: 500;
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 150ms ease;
}

.btn-ghost:hover {
  background: rgba(255,255,255,0.05);
  color: #EDEDED;
}

/* Danger button */
.btn-danger {
  background: rgba(239,68,68,0.12);
  color: #EF4444;
  border: 1px solid rgba(239,68,68,0.25);
  font-size: 13px;
  font-weight: 600;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 150ms ease;
}

.btn-danger:hover {
  background: rgba(239,68,68,0.2);
  border-color: rgba(239,68,68,0.4);
  box-shadow: 0 0 20px rgba(239,68,68,0.2);
  transform: translateY(-1px);
}

/* ============================================================
   INPUT SYSTEM
   ============================================================ */

.input {
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px;
  color: #EDEDED;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 400;
  padding: 9px 12px;
  width: 100%;
  outline: none;
  transition: all 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.input::placeholder {
  color: #555555;
}

.input:hover {
  border-color: rgba(255,255,255,0.18);
  background: rgba(255,255,255,0.055);
}

.input:focus {
  border-color: rgba(99,102,241,0.6);
  background: rgba(99,102,241,0.06);
  box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
}

.input:focus::placeholder {
  color: #444444;
}

/* ============================================================
   BADGE / STATUS PILL SYSTEM
   ============================================================ */

.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: 'Inter', sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
}

/* Dot indicator inside badge */
.badge::before {
  content: '';
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
}

.badge-success {
  color: #10B981;
  background: rgba(16,185,129,0.1);
  border-color: rgba(16,185,129,0.2);
}

.badge-warning {
  color: #F59E0B;
  background: rgba(245,158,11,0.1);
  border-color: rgba(245,158,11,0.2);
}

.badge-danger {
  color: #EF4444;
  background: rgba(239,68,68,0.1);
  border-color: rgba(239,68,68,0.2);
}

.badge-info {
  color: #6366F1;
  background: rgba(99,102,241,0.1);
  border-color: rgba(99,102,241,0.2);
}

.badge-neutral {
  color: #888888;
  background: rgba(255,255,255,0.05);
  border-color: rgba(255,255,255,0.08);
}

/* ============================================================
   TABLE SYSTEM
   ============================================================ */

.table-wrapper {
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 14px;
  overflow: hidden;
}

.table-premium {
  width: 100%;
  border-collapse: collapse;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
}

.table-premium thead {
  background: rgba(255,255,255,0.02);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}

.table-premium th {
  color: #888888;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 11px 16px;
  text-align: left;
  white-space: nowrap;
}

/* Sortable column header */
.table-premium th.sortable {
  cursor: pointer;
  user-select: none;
}

.table-premium th.sortable:hover {
  color: #EDEDED;
}

.table-premium td {
  padding: 13px 16px;
  color: #EDEDED;
  border-bottom: 1px solid rgba(255,255,255,0.04);
  vertical-align: middle;
}

.table-premium tbody tr {
  transition: background 150ms ease;
}

.table-premium tbody tr:hover {
  background: rgba(255,255,255,0.025);
  cursor: pointer;
}

.table-premium tbody tr:last-child td {
  border-bottom: none;
}

/* ============================================================
   SIDEBAR SYSTEM
   ============================================================ */

.sidebar {
  background: #0C0C0F;
  border-right: 1px solid rgba(255,255,255,0.06);
  width: 240px;
  height: 100vh;
  position: fixed;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  transition: width 250ms cubic-bezier(0.16, 1, 0.3, 1);
  z-index: 50;
}

.sidebar.collapsed {
  width: 64px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  margin: 1px 8px;
  border-radius: 8px;
  color: #888888;
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 150ms ease;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
}

.nav-item:hover {
  background: rgba(255,255,255,0.05);
  color: #EDEDED;
}

.nav-item.active {
  background: rgba(99,102,241,0.12);
  color: #A5B4FC;
  border: 1px solid rgba(99,102,241,0.2);
}

.nav-item.active .nav-icon {
  color: #6366F1;
}

/* Nav section label */
.nav-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #444444;
  padding: 8px 20px 4px;
  margin-top: 8px;
}

/* ============================================================
   HEADER SYSTEM
   ============================================================ */

.header {
  position: fixed;
  top: 0;
  left: 240px; /* sidebar width */
  right: 0;
  height: 56px;
  background: rgba(9,9,11,0.85);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  padding: 0 24px;
  z-index: 40;
  transition: left 250ms cubic-bezier(0.16, 1, 0.3, 1);
}

/* ============================================================
   SKELETON LOADER SYSTEM
   ============================================================ */

.skeleton {
  background: linear-gradient(
    90deg,
    rgba(255,255,255,0.03) 25%,
    rgba(255,255,255,0.06) 50%,
    rgba(255,255,255,0.03) 75%
  );
  background-size: 400px 100%;
  animation: shimmer 1.8s linear infinite;
  border-radius: 6px;
}

.skeleton-text {
  height: 14px;
  width: 60%;
  margin-bottom: 8px;
}

.skeleton-text-sm {
  height: 12px;
  width: 40%;
}

.skeleton-card {
  height: 100px;
  border-radius: 14px;
}

.skeleton-row {
  height: 52px;
  border-radius: 6px;
  margin-bottom: 1px;
}

/* ============================================================
   PAGE TRANSITIONS
   ============================================================ */

.page-enter {
  animation: slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

/* ============================================================
   SCROLLBAR (premium thin scrollbar)
   ============================================================ */

::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.12);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255,255,255,0.2);
}

/* ============================================================
   FOCUS RING (accessibility + premium feel)
   ============================================================ */

*:focus-visible {
  outline: 2px solid rgba(99,102,241,0.6);
  outline-offset: 2px;
  border-radius: 4px;
}

/* ============================================================
   MODAL / DIALOG OVERLAY
   ============================================================ */

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.7);
  backdrop-filter: blur(4px);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fade-in 0.2s ease;
}

.modal-content {
  background: #111115;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 16px;
  box-shadow: 0 25px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05);
  animation: scale-in 0.25s cubic-bezier(0.16, 1, 0.3, 1);
  max-width: 560px;
  width: 90%;
  overflow: hidden;
}

.modal-header {
  padding: 20px 24px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}

.modal-body {
  padding: 20px 24px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid rgba(255,255,255,0.06);
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

/* ============================================================
   DROPDOWN / MENU
   ============================================================ */

.dropdown-menu {
  background: #18181B;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 10px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05);
  padding: 4px;
  min-width: 180px;
  animation: scale-in 0.15s cubic-bezier(0.16, 1, 0.3, 1);
  transform-origin: top center;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 400;
  color: #888888;
  cursor: pointer;
  transition: all 100ms ease;
}

.dropdown-item:hover {
  background: rgba(255,255,255,0.06);
  color: #EDEDED;
}

.dropdown-item.danger:hover {
  background: rgba(239,68,68,0.1);
  color: #EF4444;
}

.dropdown-divider {
  height: 1px;
  background: rgba(255,255,255,0.06);
  margin: 4px 0;
}

/* ============================================================
   TOOLTIP
   ============================================================ */

.tooltip {
  background: #1C1C21;
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 6px;
  color: #EDEDED;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.5);
}

/* ============================================================
   PRINT STYLES
   ============================================================ */

@media print {
  body {
    background-color: #fff !important;
    color: #000 !important;
  }
  .sidebar, .header, .btn-primary, .btn-secondary, .btn-ghost,
  .print-hide, nav, .page-actions {
    display: none !important;
  }
  .print-only {
    display: block !important;
  }
  .card {
    border: 1px solid #e5e7eb !important;
    background: #fff !important;
  }
}

/* ============================================================
   DASHBOARD AMBIENT GLOW (hero effect)
   ============================================================ */

.ambient-glow {
  position: absolute;
  top: -200px;
  left: 50%;
  transform: translateX(-50%);
  width: 600px;
  height: 400px;
  background: radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%);
  pointer-events: none;
  z-index: 0;
}
```

---

### PROMPT B-4: Component Updates — Sidebar, Header, Dashboard Cards

```
Update these specific components with the new premium styles:

SIDEBAR (Sidebar.jsx):
- Apply class: "sidebar" (defined in index.css)
- VendorBridge logo: Use Plus Jakarta Sans font-weight 700, text-gradient class on "Vendor" and white on "Bridge"
- Nav items: use "nav-item" class, add nav-icon span around lucide icons
- Active item: add "active" class when route matches
- Section labels (MAIN MENU, PROCUREMENT, etc.): use "nav-label" class
- User profile block at bottom: avatar (2-letter initials in gradient bg circle), name in Plus Jakarta Sans weight 600, role badge (use badge-neutral class), logout icon button
- Collapse toggle: chevron icon, bottom of sidebar

HEADER (Header.jsx):
- Apply class: "header"
- Page title: Plus Jakarta Sans, font-size 15px, font-weight 600, letter-spacing -0.02em
- Search bar (Cmd+K): secondary btn style, show "⌘ K" keyboard shortcut on right, width 220px
- Notification bell: ghost button, red dot for unread count
- Avatar: 32px circle, gradient bg, initials in Plus Jakarta Sans weight 600

KPI CARDS (Dashboard.jsx):
Each card must have ALL of these:
  - Outer div: "card" class + padding 20px
  - Icon: 36px circle, color-matched bg (e.g., rgba(99,102,241,0.15) for indigo), centered lucide icon
  - Label: font Inter 11px uppercase letter-spacing 0.06em color #888888
  - Value: "text-kpi" class (Plus Jakarta Sans 700, 2rem, letter-spacing -0.04em)
  - Trend line: small (12px) text, emerald for positive trend, red for negative. Include up/down triangle icon.
  - Bottom: thin sparkline (use Recharts ResponsiveContainer 60px height, no axes, no tooltip, just the line)

CHART CARDS:
  - Wrapper: "card" class
  - Card header: flex row, title (Plus Jakarta Sans 14px weight 600) left, optional legend right
  - Chart area: 280px height minimum
  - Chart colors: use #6366F1 (primary), #8B5CF6 (secondary), #10B981 (success), #F59E0B (warning)
  - Tooltip: dark bg #18181B, border rgba(255,255,255,0.1), border-radius 8px, font Inter 12px

TABLES:
  - Wrapper: "table-wrapper" class
  - Table: "table-premium" class
  - All reference IDs (PO#, RFQ#, INV#): wrap in <span class="text-ref">
  - Status: use badge classes
  - Actions column: three-dot button (btn-ghost) that opens dropdown-menu
```

---

### PROMPT B-5: Page-Specific Polish

```
Apply these page-specific improvements:

DASHBOARD PAGE:
1. Add position: relative and overflow: hidden to the main content wrapper
2. Add <div class="ambient-glow"> as first child of the wrapper — this creates the soft indigo glow at top center
3. The KPI row: use a responsive grid with 4 columns, gap-4
4. Add a thin animated gradient border to the "Pending Approvals" card when count > 0:
   border: 1px solid; border-image: linear-gradient(135deg, #6366F1, #8B5CF6) 1;
   Note: because border-image breaks border-radius, use this instead:
   background: linear-gradient(#111115, #111115) padding-box,
               linear-gradient(135deg, #6366F1, #8B5CF6) border-box;
   border: 1px solid transparent;

VENDOR TABLE:
1. Avatar column: show initials in a 32px circle. Generate bg color from vendor name string
   (pick from a set of 8 muted colors: indigo, violet, emerald, amber, rose, cyan, orange, teal)
2. Rating column: use filled star SVGs (gold #F59E0B) not just text
3. Actions three-dot: position dropdown above row when row is near bottom of viewport

RFQ LIST:
1. Deadline chip: if < 3 days → red badge-danger, 3–7 days → yellow badge-warning, >7 → green badge-success
2. Vendor invited column: show stacked avatar circles (up to 3, then "+X" chip)
3. Add a subtle left border to Open/urgent rows: border-left: 3px solid #F59E0B

QUOTATION COMPARISON TABLE:
1. This is the most important page visually. Make the "BEST PRICE" cell:
   background: rgba(16,185,129,0.08)
   border: 1px solid rgba(16,185,129,0.25)
   font-weight: 700
   Include a small emerald badge "BEST ₹"
2. Table header (vendor name row): use gradient bg card-accent for the selected/winning vendor column
3. The "Recommended" vendor column: add a subtle indigo glow effect:
   box-shadow: 0 0 0 1px rgba(99,102,241,0.3) inset

APPROVAL CARDS:
1. Pending cards: add left border 3px solid #6366F1
2. Approved: left border 3px solid #10B981
3. Rejected: left border 3px solid #EF4444
4. Amount: use text-kpi class for the ₹ amount number

PO/INVOICE DOCUMENT VIEW:
1. Switch the document background to #FFFFFF (white) 
2. Text: #111827 (dark)
3. This creates a "paper on dark background" premium effect
4. The white card gets: box-shadow: 0 20px 80px rgba(0,0,0,0.8)
5. Header stripe on the document: gradient-accent background (indigo-violet)
6. "PURCHASE ORDER" / "INVOICE" text: white, Plus Jakarta Sans, font-weight 800, letter-spacing -0.03em
7. The PO/invoice document is intentionally light (white) against the dark UI — this contrast is intentional and looks premium (like Stripe's receipts)
```

---

### PROMPT B-6: Micro-Interactions & Animation Pass

```
Add these specific micro-interactions across the app:

1. PAGE TRANSITION:
Wrap the React Router <Routes> outlet in a component that applies "page-enter" class on mount.
Use useLocation from react-router-dom to detect route changes and re-trigger animation.

2. BUTTON PRESS FEEDBACK:
All buttons already have :active transforms in CSS.
Additionally: on any primary action button (Save, Submit, Approve), show an inline spinner (12px, white, spinning) next to the label while loading. Replace it back to the icon/label after 1.2 seconds (mock delay).

3. NUMBER COUNTER ANIMATION (Dashboard KPI cards):
When the dashboard mounts, animate all KPI numbers from 0 to their target value.
Duration: 1000ms, easing: easeOutCubic
Use a custom hook: useCountUp(target, duration)

4. SKELETON → CONTENT TRANSITION:
All list/table pages: show skeleton rows (use .skeleton.skeleton-row) for 800ms on mount.
Then crossfade to real content: opacity 0 → 1 over 300ms.

5. TOAST NOTIFICATIONS:
Position: top-right, offset 80px from top (below header), 16px from right
Entry: slide in from right (translateX 100% → 0) + fade in, 250ms
Exit: slide out to right + fade out, 200ms
Auto-dismiss: 4 seconds
Max 3 toasts visible at once, stack vertically with 8px gap

6. SIDEBAR COLLAPSE:
When collapsing (240px → 64px):
  - Icon: stays, scales slightly (1.05x) for 200ms
  - Text label: fades out (opacity 1 → 0) over 150ms, then hidden
  - Logo text: same — fades out
When expanding (64px → 240px):
  - Text label: fades in (opacity 0 → 1) with 100ms delay after width finishes

7. TABLE ROW HOVER:
All table rows: background transition 150ms ease
Add a 1px left border that slides in on hover:
  transition: border-left-width 100ms ease;
  On hover: border-left: 2px solid rgba(99,102,241,0.4);

8. STATUS BADGE CHANGE:
When a status badge value changes (e.g., Pending → Approved):
Briefly scale the badge to 1.15x then back to 1x over 300ms.
Change the color with a 200ms transition.

9. NOTIFICATION BELL:
When a new notification arrives:
  - Bell icon briefly shakes (wiggle animation, 400ms)
  - Badge count bumps: scale 1 → 1.3 → 1 over 300ms

10. MODAL OPEN/CLOSE:
Open: overlay fades in (200ms), content scales in (250ms, cubic-bezier(0.16,1,0.3,1))
Close: overlay fades out (150ms), content scales down slightly (150ms)
Clicking overlay → close modal
Escape key → close modal
```

---

### PROMPT B-7: Final Polish Checklist

```
Before finishing, verify and fix each of these:

TYPOGRAPHY CHECK:
□ All page titles (h1, h2) use Plus Jakarta Sans, weight 600+, letter-spacing negative
□ All table data uses Inter, 13px, weight 400
□ All KPI numbers use Plus Jakarta Sans, weight 700, letter-spacing -0.04em
□ All reference IDs (PO#, RFQ#, GST, IFSC) use JetBrains Mono, 12px
□ All button labels use Plus Jakarta Sans, weight 600, 13px
□ No element uses the default browser font

COLOR CHECK:
□ No pure white (#FFFFFF) text anywhere in the dark UI (use #EDEDED max)
□ No pure black (#000000) backgrounds (use #09090B)
□ Secondary text is exactly #888888 (not gray-500 which renders differently)
□ All status badges use the .badge system with correct semantic colors
□ Charts only use the defined brand color palette

SPACING CHECK:
□ Page content top padding: 80px (56px header + 24px)
□ Page content left padding: 264px (240px sidebar + 24px)
□ Card internal padding: 20px
□ Table cell padding: 13px 16px
□ Between cards gap: 16px (gap-4)
□ Section spacing: 32px (space-y-8)

BORDER & SHADOW CHECK:
□ All cards have border: 1px solid rgba(255,255,255,0.07)
□ No card has a heavy/obvious drop shadow (subtle only)
□ Primary buttons have the 3-layer box-shadow system
□ Inputs show focus ring (0 0 0 3px rgba(99,102,241,0.15)) on focus

INTERACTION CHECK:
□ Every clickable element changes on hover (color, bg, or transform)
□ All buttons have :active states
□ No hover state uses opacity alone — must change background or color too
□ Focus rings visible on all interactive elements for keyboard nav

EMPTY STATE CHECK:
□ Every list page has an empty state (icon + heading + action button)
□ Empty state icons are lucide icons (not images)
□ Empty state uses: icon in 48px circle with subtle bg, h3 title, gray description, primary button

PERFORMANCE CHECK:
□ backdrop-filter only on .glass and .header (not every card) to avoid GPU thrash
□ Animations use transform and opacity only (not width/height/top)
□ No animation duration over 400ms
□ Skeleton loaders use CSS animation (not JS)
```

---

## SECTION C — WHAT TO TELL ANTI-GRAVITY RIGHT NOW

Use this as your **first prompt** to anti-gravity:

```
I want to completely redesign the UI of VendorBridge to look premium like Linear, Vercel, and Stripe dashboards.
Do NOT change any functionality. Only change visual styles.

Follow this plan in order:

STEP 1: Modify index.html — add Plus Jakarta Sans + Inter + JetBrains Mono from Google Fonts. Set body background #09090B.

STEP 2: Replace tailwind.config.js theme with a new deep dark design system. Key colors:
  bg.primary: #09090B, bg.secondary: #0C0C0F, bg.tertiary: #111115
  accent: #6366F1, accent-hover: #4F46E5
  text.primary: #EDEDED, text.secondary: #888888
  surface cards: rgba(255,255,255,0.03) with border rgba(255,255,255,0.07)
  Add custom animations: shimmer, fade-in, slide-up, glow-pulse

STEP 3: Rewrite src/index.css with:
  - Full typography system: Plus Jakarta Sans for headings/buttons/KPIs, Inter for body/tables, JetBrains Mono for reference IDs
  - .card, .glass, .btn-primary, .btn-secondary, .btn-ghost, .btn-danger utility classes
  - .input class with premium focus states
  - .badge, .badge-success, .badge-warning, .badge-danger, .badge-info classes
  - .table-wrapper, .table-premium, th, td, tr:hover classes
  - .sidebar, .nav-item, .nav-item.active, .header classes
  - .skeleton, .skeleton-row shimmer animation
  - Thin 4px scrollbar styling
  - .modal-overlay, .modal-content, .dropdown-menu, .dropdown-item classes
  - @media print styles to hide nav, show only document

STEP 4: Update Sidebar.jsx — apply sidebar class, premium nav-item styles, gradient logo text, user profile block at bottom
STEP 5: Update Header.jsx — apply glass effect, Plus Jakarta Sans title, Cmd+K search bar
STEP 6: Update Dashboard KPI cards — apply text-kpi for numbers, ambient-glow div, sparkline charts
STEP 7: Apply page-enter animation class on route changes
STEP 8: Make PO/Invoice documents white (#FFFFFF) background with dark text — like a real paper document on dark UI

Do all 8 steps now and show me the result.
```

---

## SECTION D — QUICK REFERENCE: COLOR & FONT CHEATSHEET

(Pin this. Use it when anti-gravity asks "what color should X be?")

| Element | Value |
|---|---|
| Page background | `#09090B` |
| Sidebar background | `#0C0C0F` |
| Cards | `rgba(255,255,255,0.03)` |
| Card border | `rgba(255,255,255,0.07)` |
| Primary text | `#EDEDED` |
| Secondary text | `#888888` |
| Muted text | `#555555` |
| Primary accent | `#6366F1` |
| Accent hover | `#4F46E5` |
| Success | `#10B981` |
| Warning | `#F59E0B` |
| Danger | `#EF4444` |
| Info | `#3B82F6` |
| Page title font | `Plus Jakarta Sans 600, -0.03em` |
| KPI number font | `Plus Jakarta Sans 700, -0.04em` |
| Body text font | `Inter 400` |
| Table data font | `Inter 400, 13px` |
| Reference IDs | `JetBrains Mono 500, 12px` |
| Button font | `Plus Jakarta Sans 600, 13px` |
| Badge font | `Inter 600, 11px, uppercase` |
| Card border-radius | `14px` |
| Button border-radius | `8px` |
| Input border-radius | `8px` |
| Modal border-radius | `16px` |
| Primary transition | `150ms cubic-bezier(0.16, 1, 0.3, 1)` |

---

*VendorBridge UI Feedback v2.0 — Ready to paste into Anti-Gravity / Bolt / Lovable*

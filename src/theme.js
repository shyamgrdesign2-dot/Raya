/* Appearance (10 Nov 2026, Mothi: "add theme toggle for light & dark mode"). A choice per person and per browser, like the collapsed
   sidebar: 'system' (follow the computer, the default), 'light' or 'dark'. It sets data-theme on <html>; the dark values are in
   styles/tokens.generated.css. Applied on import, before the first paint (main.jsx imports this first). */
const KEY = 'raya_theme'
export const THEMES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]
export const getTheme = () => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch { return 'system' } }
export const applyTheme = v => { const el = document.documentElement; if (v === 'light' || v === 'dark') el.setAttribute('data-theme', v); else el.removeAttribute('data-theme') }
export const setTheme = v => { try { if (v === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v) } catch {} applyTheme(v); window.dispatchEvent(new Event('raya:appearance')) }
applyTheme(getTheme())

export type Theme = 'light' | 'dark'

export function getTheme(): Theme {
  return (localStorage.getItem('theme') as Theme) ?? 'light'
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem('theme', theme)
}

export function initTheme() {
  applyTheme(getTheme())
}

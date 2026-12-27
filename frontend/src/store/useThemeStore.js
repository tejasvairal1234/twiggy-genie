import { create } from 'zustand';

const savedTheme = (() => {
  try {
    return localStorage.getItem('tg_theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
})();

function applyThemeClass(theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

applyThemeClass(savedTheme);

export const useThemeStore = create((set) => ({
  theme: savedTheme,
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('tg_theme', next);
      } catch {
        // Ignore storage restrictions
      }
      applyThemeClass(next);
      return { theme: next };
    }),
}));

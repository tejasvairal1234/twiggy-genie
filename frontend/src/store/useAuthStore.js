import { create } from 'zustand';
import { apiRequest } from '../lib/api.js';

const savedToken = localStorage.getItem('tg_token');
const savedUser = (() => {
  try {
    const raw = localStorage.getItem('tg_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

export const useAuthStore = create((set, get) => ({
  token: savedToken || null,
  user: savedUser,
  isLoading: false,

  setAuth: ({ user, token }) => {
    localStorage.setItem('tg_token', token);
    localStorage.setItem('tg_user', JSON.stringify(user));
    set({ user, token });
  },

  setUser: (user) => {
    localStorage.setItem('tg_user', JSON.stringify(user));
    set({ user });
  },

  fetchMe: async () => {
    const token = get().token;
    if (!token) return null;
    set({ isLoading: true });
    try {
      const { user } = await apiRequest('/auth/me', { token });
      localStorage.setItem('tg_user', JSON.stringify(user));
      set({ user, isLoading: false });
      return user;
    } catch {
      localStorage.removeItem('tg_token');
      localStorage.removeItem('tg_user');
      set({ user: null, token: null, isLoading: false });
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('tg_token');
    localStorage.removeItem('tg_user');
    set({ user: null, token: null });
  },
}));

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../lib/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isInitialized: false,

      setAuth: (user, accessToken) => {
        if (accessToken) {
          localStorage.setItem('vendorbridge_access', accessToken);
        } else {
          localStorage.removeItem('vendorbridge_access');
        }
        set({ user, accessToken, isInitialized: true });
      },

      clearAuth: () => {
        localStorage.removeItem('vendorbridge_access');
        set({ user: null, accessToken: null, isInitialized: true });
      },

      login: async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        if (res.data.accessToken) {
          get().setAuth(res.data.user, res.data.accessToken);
        }
        return res.data;
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch (e) {
          console.error('Logout failed on server', e);
        } finally {
          get().clearAuth();
          window.location.href = '/login';
        }
      },

      checkAuth: async () => {
        const token = localStorage.getItem('vendorbridge_access');
        if (!token) {
          // No token at all — definitely not logged in
          set({ user: null, accessToken: null, isInitialized: true });
          return;
        }
        try {
          const res = await api.get('/auth/me');
          set({ user: res.data.user, accessToken: token, isInitialized: true });
        } catch (err) {
          // Token was invalid/expired — try silent refresh
          try {
            const refreshRes = await api.post('/auth/refresh', {}, { withCredentials: true });
            const newToken = refreshRes.data.accessToken;
            localStorage.setItem('vendorbridge_access', newToken);
            const meRes = await api.get('/auth/me');
            set({ user: meRes.data.user, accessToken: newToken, isInitialized: true });
          } catch {
            // Refresh also failed — clean up
            localStorage.removeItem('vendorbridge_access');
            set({ user: null, accessToken: null, isInitialized: true });
          }
        }
      },

      refreshToken: async () => {
        try {
          const res = await api.post('/auth/refresh', {}, { withCredentials: true });
          const newAccessToken = res.data.accessToken;
          get().setAuth(get().user, newAccessToken);
          return newAccessToken;
        } catch (err) {
          get().clearAuth();
          throw err;
        }
      },
    }),
    {
      name: 'vendorbridge_auth',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => {
        // Called when zustand finishes hydrating from localStorage.
        // We set isInitialized = true so ProtectedRoute / GuestRoute
        // stop showing blank screens while waiting for checkAuth.
        return (state) => {
          if (state) {
            state.isInitialized = true;
          }
        };
      },
    }
  )
);

/**
 * Legacy useStore — now a thin bridge to useAuthStore.
 * All auth state (currentUser, login, logout, etc.) is delegated to the
 * canonical auth store so there is a single source of truth.
 *
 * Components that import `useStore` continue to work unchanged because
 * the selector `s => s.currentUser` is forwarded to `useAuthStore.user`.
 */
import { create } from 'zustand';
import { useAuthStore } from '@/store/authStore';

const useStore = create((set, get) => ({
  // ─── Auth (delegated to useAuthStore) ───
  get currentUser() {
    return useAuthStore.getState().user;
  },

  get isAuthenticated() {
    return !!useAuthStore.getState().user;
  },

  // ─── UI State ───
  theme: localStorage.getItem('vendorbridge-theme') || 'dark',
  sidebarCollapsed: false,

  // ─── Auth Actions (delegated) ───
  logout: () => useAuthStore.getState().logout(),

  switchRole: async (role) => {
    // Not implemented on the backend yet — no-op for now
    console.warn('switchRole not yet implemented on the backend');
  },

  // ─── UI Actions ───
  toggleTheme: () => {
    set(state => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('vendorbridge-theme', next);
      return { theme: next };
    });
  },

  toggleSidebar: () => set(state => ({ sidebarCollapsed: !state.sidebarCollapsed })),
}));

// Keep useStore.currentUser in sync whenever useAuthStore changes.
// This ensures `useStore(s => s.currentUser)` triggers re-renders.
useAuthStore.subscribe((authState) => {
  useStore.setState({ currentUser: authState.user });
});

// Initialize with current auth state
useStore.setState({ currentUser: useAuthStore.getState().user });

export default useStore;

import { create } from 'zustand';
import { login as apiLogin, signup as apiSignup, setSessionToken, logout } from '../lib/insforge';

interface AuthState {
  token: string | null;
  user: { email: string } | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string) => Promise<void>;
  logout: () => void;
  restoreSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const token = await apiLogin(email, password);
      localStorage.setItem('db_session_token', token);
      set({ token, user: { email }, loading: false });
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  signup: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const token = await apiSignup(email, password);
      if (token) {
        localStorage.setItem('db_session_token', token);
        set({ token, user: { email }, loading: false });
      } else {
        set({ loading: false, error: 'Signup successful — check email to verify' });
      }
    } catch (e) {
      set({ error: (e as Error).message, loading: false });
    }
  },

  logout: () => {
    localStorage.removeItem('db_session_token');
    setSessionToken(null);
    set({ token: null, user: null });
  },

  restoreSession: () => {
    const token = localStorage.getItem('db_session_token');
    if (token) {
      setSessionToken(token);
      set({ token });
    }
  },
}));

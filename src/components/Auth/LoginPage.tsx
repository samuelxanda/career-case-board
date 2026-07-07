import { useState, type FormEvent } from 'react';
import { useAuthStore } from '../../stores/authStore';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignup, setIsSignup] = useState(false);
  const { login, signup, loading, error } = useAuthStore();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSignup) {
      await signup(email, password);
    } else {
      await login(email, password);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-cork-dark p-4">
      <div className="bg-cork-card rounded-lg shadow-2xl p-8 w-full max-w-sm">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-full bg-cork-mid flex items-center justify-center shadow-lg">
            <svg viewBox="0 0 24 24" className="w-8 h-8 text-cork-gold" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="6" r="3" />
              <rect x="6" y="12" width="12" height="8" rx="1" />
              <line x1="12" y1="9" x2="12" y2="12" />
            </svg>
          </div>
        </div>

        <h1 className="text-center text-xl font-bold text-cork-ink mb-1 font-[monospace]">
          DETECTIVE BOARD
        </h1>
        <p className="text-center text-xs text-cork-red tracking-[1px] font-bold mb-6 font-[monospace]">
          {isSignup ? 'CREATE ACCOUNT' : 'SIGN IN'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-cork-ink mb-1 font-[monospace]">
              EMAIL
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-cork-border rounded bg-white text-sm font-[monospace] min-h-[44px]"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-cork-ink mb-1 font-[monospace]">
              PASSWORD
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-cork-border rounded bg-white text-sm font-[monospace] min-h-[44px]"
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-cork-red/30 text-cork-red text-xs px-3 py-2 rounded font-[monospace]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cork-mid text-cork-gold font-bold py-2.5 rounded shadow-md hover:brightness-110 active:translate-y-[1px] disabled:opacity-50 font-[monospace] text-sm tracking-wider btn-focus"
          >
            {loading ? 'Signing in…' : isSignup ? 'CREATE ACCOUNT' : 'SIGN IN'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            onClick={() => setIsSignup(!isSignup)}
            className="text-xs text-cork-red font-bold hover:underline btn-focus bg-transparent border-none font-[monospace]"
          >
            {isSignup ? 'Already have an account? Sign in' : "Don't have an account? Create one"}
          </button>
        </div>
      </div>
    </div>
  );
}

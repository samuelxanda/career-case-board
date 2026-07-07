import { useEffect, type ReactNode } from 'react';
import { useAuthStore } from '../../stores/authStore';
import LoginPage from './LoginPage';

interface AuthGuardProps {
  children: ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const token = useAuthStore((s) => s.token);
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const loading = useAuthStore((s) => s.loading);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  if (!token && !loading) {
    return <LoginPage />;
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-cork-dark flex items-center justify-center text-cork-gold text-sm">
        Restoring session...
      </div>
    );
  }

  return <>{children}</>;
}

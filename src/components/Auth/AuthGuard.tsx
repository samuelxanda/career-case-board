import { useEffect, type ReactNode } from 'react';
import { useAuthStore } from '../../stores/authStore';
import LoginPage from './LoginPage';

interface AuthGuardProps {
  children: ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
  const token = useAuthStore((s) => s.token);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  if (!token) {
    return <LoginPage />;
  }

  return <>{children}</>;
}

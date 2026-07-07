import type { ReactNode } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useBoardStore } from '../../stores/boardStore';
import { flushAllPending } from '../../lib/persistQueue';

interface AppShellProps {
  title: string;
  children: ReactNode;
  showBack?: boolean;
}

export default function AppShell({ title, children, showBack = false }: AppShellProps) {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaceId, boardId } = useParams();
  const flushBoard = useBoardStore((s) => s.flushBoard);
  const stopPolling = useBoardStore((s) => s.stopPolling);

  const flushAnd = async (next: () => void) => {
    await flushAllPending();
    await flushBoard();
    stopPolling();
    next();
  };

  const handleBack = () => {
    void flushAnd(() => {
      if (location.pathname.includes('/timeline') && workspaceId && boardId) {
        navigate(`/workspace/${workspaceId}/board/${boardId}`);
      } else if (location.pathname.includes('/board/') && workspaceId) {
        navigate(`/workspace/${workspaceId}`);
      } else {
        navigate('/');
      }
    });
  };

  const handleHome = () => {
    void flushAnd(() => navigate('/'));
  };

  return (
    <div className="flex flex-col min-h-dvh bg-cork-dark overflow-hidden">
      <header className="safe-top bg-gradient-to-b from-cork-mid to-cork-toolbar px-3 py-2 flex items-center gap-2 shadow-lg z-50 min-h-[48px]">
        {showBack ? (
          <button
            onClick={handleBack}
            className="text-cork-gold text-lg px-2 min-w-[44px] min-h-[44px] flex items-center justify-center btn-focus"
            aria-label="Back"
          >
            ←
          </button>
        ) : (
          <button
            onClick={() => void handleHome()}
            className="text-cork-gold text-xs font-bold font-[monospace] tracking-wider hidden sm:block btn-focus px-2 min-h-[44px]"
          >
            CASE BOARD
          </button>
        )}
        <h1 className="text-cork-gold text-sm font-bold font-[monospace] truncate flex-1">
          {title}
        </h1>
        <span className="text-cork-gold/70 text-xs hidden md:inline truncate max-w-[120px]">
          {user?.email}
        </span>
        <button
          onClick={logout}
          className="text-cork-gold text-xs px-2 py-1 border border-cork-gold/40 rounded min-h-[44px] btn-focus"
        >
          Logout
        </button>
      </header>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}

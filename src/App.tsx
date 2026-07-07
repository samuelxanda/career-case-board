import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import AuthGuard from './components/Auth/AuthGuard';
import HomeView from './components/Home/HomeView';
import WorkspaceView from './components/Home/WorkspaceView';
import BoardView from './components/Board/BoardView';
import { useAuthStore } from './stores/authStore';
import { useWorkspaceStore } from './stores/workspaceStore';
import { ListSkeleton } from './components/ui/Skeleton';

const TimelineView = lazy(() => import('./components/Timeline/TimelineView'));

function WorkspaceBootstrap() {
  const userId = useAuthStore((s) => s.userId);
  const loadWorkspaces = useWorkspaceStore((s) => s.loadWorkspaces);
  const ensureDefault = useWorkspaceStore((s) => s.ensureDefaultWorkspace);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      await loadWorkspaces();
      if (useWorkspaceStore.getState().workspaces.length === 0) {
        await ensureDefault(userId);
      }
    })();
  }, [userId, loadWorkspaces, ensureDefault]);

  return null;
}

function App() {
  return (
    <AuthGuard>
      <WorkspaceBootstrap />
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/workspace/:workspaceId" element={<WorkspaceView />} />
        <Route path="/workspace/:workspaceId/board/:boardId" element={<BoardView />} />
        <Route
          path="/workspace/:workspaceId/board/:boardId/timeline"
          element={
            <Suspense fallback={<div className="min-h-dvh bg-cork-dark p-4"><ListSkeleton rows={5} /></div>}>
              <TimelineView />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthGuard>
  );
}

export default App;

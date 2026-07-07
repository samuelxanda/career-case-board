import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import AppShell from '../Layout/AppShell';
import CreateDialog from '../ui/CreateDialog';
import { ListSkeleton } from '../ui/Skeleton';

export default function HomeView() {
  const navigate = useNavigate();
  const userId = useAuthStore((s) => s.userId);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const loading = useWorkspaceStore((s) => s.loading);
  const loadWorkspaces = useWorkspaceStore((s) => s.loadWorkspaces);
  const createWorkspace = useWorkspaceStore((s) => s.createWorkspace);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (userId) void loadWorkspaces();
  }, [userId, loadWorkspaces]);

  return (
    <AppShell title="My Workspaces">
      <div className="p-4 max-w-2xl mx-auto">
        <p className="text-cork-gold/70 text-sm mb-4 font-[monospace]">
          Each workspace is a directory for a different situation — career, people research, personal goals.
        </p>
        {loading ? (
          <ListSkeleton rows={3} />
        ) : workspaces.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-cork-gold/70 text-sm mb-4">No workspaces yet. Create one to get started.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => navigate(`/workspace/${ws.id}`)}
                className="w-full text-left p-4 rounded-lg border border-cork-gold/30 bg-cork-mid/50 hover:bg-cork-mid flex items-center gap-3 min-h-[56px] btn-focus"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: ws.color }}
                  aria-hidden
                />
                <span className="text-cork-gold font-bold text-sm">{ws.name}</span>
              </button>
            ))}
          </div>
        )}
        <button
          onClick={() => setShowCreate(true)}
          className="mt-4 w-full py-3 rounded-lg bg-cork-gold text-cork-dark font-bold text-sm min-h-[44px] btn-focus"
        >
          + New Workspace
        </button>
      </div>
      <CreateDialog
        open={showCreate}
        title="New Workspace"
        placeholder="e.g. Career, People Research..."
        onConfirm={async (name) => {
          if (userId) {
            await createWorkspace(name, userId);
            setShowCreate(false);
          }
        }}
        onCancel={() => setShowCreate(false)}
      />
    </AppShell>
  );
}

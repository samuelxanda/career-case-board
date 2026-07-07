import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import AppShell from '../Layout/AppShell';
import CreateDialog from '../ui/CreateDialog';
import { ListSkeleton } from '../ui/Skeleton';

export default function WorkspaceView() {
  const navigate = useNavigate();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const userId = useAuthStore((s) => s.userId);
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const boards = useWorkspaceStore((s) => s.boards);
  const loading = useWorkspaceStore((s) => s.loading);
  const loadBoards = useWorkspaceStore((s) => s.loadBoards);
  const createBoard = useWorkspaceStore((s) => s.createBoard);
  const deleteBoard = useWorkspaceStore((s) => s.deleteBoard);
  const [showCreate, setShowCreate] = useState(false);

  const workspace = workspaces.find((w) => w.id === workspaceId);

  useEffect(() => {
    if (workspaceId) void loadBoards(workspaceId);
  }, [workspaceId, loadBoards]);

  const openBoard = (boardId: string) => {
    if (!workspaceId) return;
    navigate(`/workspace/${workspaceId}/board/${boardId}`);
  };

  return (
    <AppShell title={workspace?.name ?? 'Workspace'} showBack>
      <div className="p-4 max-w-2xl mx-auto">
        {loading ? (
          <ListSkeleton rows={4} />
        ) : boards.length === 0 ? (
          <p className="text-cork-gold/70 text-sm mb-4">
            No boards in this workspace yet. Create one to start pinning evidence.
          </p>
        ) : (
          <div className="space-y-2">
            {boards.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-2 p-3 rounded-lg border border-cork-gold/30 bg-cork-mid/50"
              >
                <button
                  onClick={() => openBoard(b.id)}
                  className="flex-1 text-left text-cork-gold font-bold text-sm min-h-[44px] btn-focus"
                >
                  {b.name}
                  <span className="block text-xs text-cork-gold/70 font-normal capitalize">
                    {b.status}
                  </span>
                </button>
                <button
                  onClick={() => {
                    if (window.confirm(`Delete board "${b.name}"?`)) deleteBoard(b.id);
                  }}
                  aria-label={`Delete board ${b.name}`}
                  className="text-cork-red text-lg px-2 min-h-[44px] min-w-[44px] btn-focus"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <button
          onClick={() => setShowCreate(true)}
          className="mt-4 w-full py-3 rounded-lg bg-cork-gold text-cork-dark font-bold text-sm min-h-[44px] btn-focus"
        >
          + New Board
        </button>
      </div>
      <CreateDialog
        open={showCreate}
        title="New Board"
        placeholder="e.g. Q3 Job Hunt..."
        onConfirm={async (name) => {
          if (workspaceId && userId) {
            const board = await createBoard(workspaceId, userId, name);
            setShowCreate(false);
            if (board) openBoard(board.id);
          }
        }}
        onCancel={() => setShowCreate(false)}
      />
    </AppShell>
  );
}

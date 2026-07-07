import { create } from 'zustand';
import { insforge } from '../lib/insforge';
import type { Board, BoardListItem, Workspace } from '../types';

interface WorkspaceState {
  workspaces: Workspace[];
  boards: BoardListItem[];
  loading: boolean;
  loadWorkspaces: () => Promise<void>;
  loadBoards: (workspaceId: string) => Promise<void>;
  createWorkspace: (name: string, userId: string) => Promise<Workspace | null>;
  updateWorkspace: (id: string, data: Partial<Workspace>) => Promise<void>;
  archiveWorkspace: (id: string) => Promise<void>;
  createBoard: (workspaceId: string, userId: string, name: string) => Promise<Board | null>;
  updateBoard: (id: string, data: Partial<Board>) => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
  ensureDefaultWorkspace: (userId: string) => Promise<Workspace | null>;
}

function mapWorkspace(row: Record<string, unknown>): Workspace {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    name: row.name as string,
    color: (row.color as string) ?? '#8B6914',
    archived: (row.archived as boolean) ?? false,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function mapBoard(row: Record<string, unknown>): Board {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    workspaceId: row.workspace_id as string,
    name: row.name as string,
    description: (row.description as string) ?? '',
    status: (row.status as Board['status']) ?? 'active',
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: [],
  boards: [],
  loading: false,

  loadWorkspaces: async () => {
    set({ loading: true });
    const { data, error } = await insforge.database
      .from('workspaces')
      .select('*')
      .eq('archived', false)
      .order('updated_at', { ascending: false });
    if (!error && data) {
      set({ workspaces: data.map(mapWorkspace) });
    }
    set({ loading: false });
  },

  loadBoards: async (workspaceId) => {
    set({ loading: true });
    const { data, error } = await insforge.database
      .from('boards')
      .select('id, name, workspace_id, status, created_at, updated_at')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false });
    if (!error && data) {
      set({
        boards: data.map((row) => ({
          id: row.id as string,
          name: row.name as string,
          workspaceId: row.workspace_id as string,
          status: (row.status as Board['status']) ?? 'active',
          createdAt: row.created_at as string,
          updatedAt: row.updated_at as string,
        })),
      });
    }
    set({ loading: false });
  },

  createWorkspace: async (name, userId) => {
    const { data, error } = await insforge.database
      .from('workspaces')
      .insert([{ name, user_id: userId, color: '#8B6914' }])
      .select();
    if (error || !data?.[0]) return null;
    const ws = mapWorkspace(data[0] as Record<string, unknown>);
    set((s) => ({ workspaces: [ws, ...s.workspaces] }));
    return ws;
  },

  updateWorkspace: async (id, patch) => {
    const { error } = await insforge.database
      .from('workspaces')
      .update({
        name: patch.name,
        color: patch.color,
        archived: patch.archived,
      })
      .eq('id', id);
    if (!error) {
      set((s) => ({
        workspaces: s.workspaces.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      }));
    }
  },

  archiveWorkspace: async (id) => {
    await get().updateWorkspace(id, { archived: true });
    set((s) => ({ workspaces: s.workspaces.filter((w) => w.id !== id) }));
  },

  createBoard: async (workspaceId, userId, name) => {
    const { data, error } = await insforge.database
      .from('boards')
      .insert([{ name, workspace_id: workspaceId, user_id: userId, status: 'active' }])
      .select();
    if (error || !data?.[0]) return null;
    const board = mapBoard(data[0] as Record<string, unknown>);
    set((s) => ({
      boards: [
        {
          id: board.id,
          name: board.name,
          workspaceId: board.workspaceId,
          status: board.status,
          createdAt: board.createdAt,
          updatedAt: board.updatedAt,
        },
        ...s.boards,
      ],
    }));
    return board;
  },

  updateBoard: async (id, patch) => {
    await insforge.database
      .from('boards')
      .update({ name: patch.name, description: patch.description, status: patch.status })
      .eq('id', id);
    set((s) => ({
      boards: s.boards.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  },

  deleteBoard: async (id) => {
    await insforge.database.from('boards').delete().eq('id', id);
    set((s) => ({ boards: s.boards.filter((b) => b.id !== id) }));
  },

  ensureDefaultWorkspace: async (userId) => {
    await get().loadWorkspaces();
    const existing = get().workspaces[0];
    if (existing) return existing;
    const ws = await get().createWorkspace('Personal', userId);
    if (ws) {
      await get().createBoard(ws.id, userId, 'Untitled Board');
    }
    return ws;
  },
}));

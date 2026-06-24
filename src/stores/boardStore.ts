import { create } from 'zustand';
import type { BoardItem, Connection, BoardState, BoardListItem } from '../types';
import { apiGet, apiPost, apiPatch, apiDelete } from '../lib/insforge';

const LOCAL_KEY = 'caseboard_backup';
const UID = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function saveLocal(state: BoardState) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch { /* ignore */ }
}

function loadLocal(): BoardState | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.items) return parsed;
    }
  } catch { /* ignore */ }
  return null;
}

interface BoardStoreState {
  items: BoardItem[];
  connections: Connection[];
  boardId: string | null;
  boardName: string;
  boards: BoardListItem[];
  syncStatus: string;
  loading: boolean;

  setItems: (items: BoardItem[]) => void;
  setConnections: (connections: Connection[]) => void;
  addItem: (type: BoardItem['type'], extra?: Partial<BoardItem>) => BoardItem;
  updateItem: (id: string, data: Partial<BoardItem>) => void;
  deleteItem: (id: string) => void;
  addConnection: (from: string, to: string) => void;
  removeConnection: (id: string) => void;
  setBoardId: (id: string | null) => void;
  setBoardName: (name: string) => void;
  setBoards: (boards: BoardListItem[]) => void;
  loadBoard: (id: string) => Promise<void>;
  loadBoards: () => Promise<void>;
  saveBoard: () => Promise<void>;
  createBoard: (name: string) => Promise<void>;
  deleteBoard: (id: string) => Promise<void>;
  resetBoard: () => void;
  getState: () => BoardState;
  loadFromLocal: () => void;
}

export const useBoardStore = create<BoardStoreState>((set, get) => ({
  items: [],
  connections: [],
  boardId: null,
  boardName: 'Untitled Board',
  boards: [],
  syncStatus: 'Ready',
  loading: false,

  setItems: (items) => set({ items }),
  setConnections: (connections) => set({ connections }),

  addItem: (type, extra = {}) => {
    const state = get();
    const now = new Date().toISOString();
    const item: BoardItem = {
      id: UID(),
      type,
      x: 100 + (state.items.length % 5) * 30,
      y: 100 + (state.items.length % 5) * 30,
      zIndex: state.items.length + 10,
      createdAt: now,
      updatedAt: now,
      ...extra,
    };
    set((s) => ({ items: [...s.items, item] }));
    return item;
  },

  updateItem: (id, data) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...data, updatedAt: new Date().toISOString() } : item
      ),
    }));
  },

  deleteItem: (id) => {
    set((state) => ({
      items: state.items.filter((i) => i.id !== id),
      connections: state.connections.filter((c) => c.from !== id && c.to !== id),
    }));
  },

  addConnection: (from, to) => {
    set((state) => ({
      connections: [...state.connections, { id: UID(), from, to }],
    }));
  },

  removeConnection: (id) => {
    set((state) => ({
      connections: state.connections.filter((c) => c.id !== id),
    }));
  },

  setBoardId: (id) => set({ boardId: id }),
  setBoardName: (name) => set({ boardName: name }),
  setBoards: (boards) => set({ boards }),

  loadBoard: async (id) => {
    set({ loading: true });
    try {
      const board = await apiGet<{ id: string; name: string; data: BoardState; items: BoardItem[]; connections: Connection[] }>(
        `/api/database/records/boards?id=eq.${id}`
      );
      // TODO: handle normalized data model once migrated
    } catch {
      // fallback to local
      const local = loadLocal();
      if (local) {
        set({ items: local.items, connections: local.connections });
      }
    }
    set({ loading: false });
  },

  loadBoards: async () => {
    try {
      const boards = await apiGet<Array<{ id: string; name: string; created_at: string; updated_at: string }>>(
        '/api/database/records/boards?order=updated_at.desc'
      );
      set({
        boards: boards.map((b) => ({
          id: b.id,
          name: b.name,
          createdAt: b.created_at,
          updatedAt: b.updated_at,
        })),
      });
    } catch { /* silently fail */ }
  },

  saveBoard: async () => {
    const state = get();
    const boardState: BoardState = { items: state.items, connections: state.connections };
    saveLocal(boardState);
    set({ syncStatus: 'Saving...' });

    try {
      if (state.boardId) {
        await apiPatch(
          `/api/database/records/boards?id=eq.${state.boardId}`,
          { data: boardState, name: state.boardName, updated_at: new Date().toISOString() }
        );
      } else {
        const result = await apiPost<Array<{ id: string }>>(
          '/api/database/records/boards',
          [{ data: boardState, name: state.boardName }]
        );
        if (result && result.length > 0) {
          set({ boardId: result[0].id });
        }
      }
      set({ syncStatus: 'Saved' });
    } catch {
      set({ syncStatus: 'Saved locally (offline)' });
    }
  },

  createBoard: async (name) => {
    try {
      const result = await apiPost<Array<{ id: string }>>(
        '/api/database/records/boards',
        [{ name, data: { items: [], connections: [] } }]
      );
      if (result && result.length > 0) {
        set({
          boardId: result[0].id,
          boardName: name,
          items: [],
          connections: [],
        });
      }
    } catch { /* fallback local only */ }
  },

  deleteBoard: async (id) => {
    try {
      await apiDelete(`/api/database/records/boards?id=eq.${id}`);
      const state = get();
      if (state.boardId === id) {
        set({ boardId: null, items: [], connections: [], boardName: 'Untitled Board' });
      }
    } catch { /* silent */ }
  },

  resetBoard: () => {
    set({ items: [], connections: [], boardId: null });
  },

  getState: () => {
    const state = get();
    return { items: state.items, connections: state.connections };
  },

  loadFromLocal: () => {
    const local = loadLocal();
    if (local) {
      set({ items: local.items, connections: local.connections });
    }
  },
}));

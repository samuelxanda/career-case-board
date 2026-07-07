import { create } from 'zustand';

interface UndoEntry {
  items: unknown[];
  connections: unknown[];
}

interface UiState {
  connectMode: boolean;
  armedPinId: string | null;
  searchQuery: string;
  undoStack: UndoEntry[];
  redoStack: UndoEntry[];
  hideUnverified: boolean;
  pendingRelType: string;
  pendingConfidence: 'confirmed' | 'suspected' | 'unverified';
  editingItemIds: Record<string, boolean>;
  connectFeedback: string | null;

  setConnectMode: (mode: boolean) => void;
  setArmedPin: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  pushUndo: (entry: UndoEntry) => void;
  popUndo: () => UndoEntry | null;
  pushRedo: (entry: UndoEntry) => void;
  popRedo: () => UndoEntry | null;
  clearRedo: () => void;
  setHideUnverified: (hide: boolean) => void;
  setPendingRelType: (t: string) => void;
  setPendingConfidence: (c: 'confirmed' | 'suspected' | 'unverified') => void;
  setItemEditing: (id: string, editing: boolean) => void;
  setConnectFeedback: (msg: string | null) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  connectMode: false,
  armedPinId: null,
  searchQuery: '',
  undoStack: [],
  redoStack: [],
  hideUnverified: false,
  pendingRelType: 'related',
  pendingConfidence: 'confirmed' as const,
  editingItemIds: {},
  connectFeedback: null,

  setConnectMode: (mode) => set({ connectMode: mode, armedPinId: null, connectFeedback: null }),

  setArmedPin: (id) => set({ armedPinId: id }),

  setSearchQuery: (q) => set({ searchQuery: q }),

  pushUndo: (entry) =>
    set((state) => ({
      undoStack: [...state.undoStack.slice(-49), entry],
    })),

  popUndo: () => {
    const state = get();
    if (state.undoStack.length === 0) return null;
    const entry = state.undoStack[state.undoStack.length - 1];
    set((s) => ({ undoStack: s.undoStack.slice(0, -1) }));
    return entry;
  },

  pushRedo: (entry) =>
    set((state) => ({
      redoStack: [...state.redoStack.slice(-49), entry],
    })),

  popRedo: () => {
    const state = get();
    if (state.redoStack.length === 0) return null;
    const entry = state.redoStack[state.redoStack.length - 1];
    set((s) => ({ redoStack: s.redoStack.slice(0, -1) }));
    return entry;
  },

  clearRedo: () => set({ redoStack: [] }),

  setHideUnverified: (hide) => set({ hideUnverified: hide }),

  setPendingRelType: (t) => set({ pendingRelType: t }),

  setPendingConfidence: (c) => set({ pendingConfidence: c }),

  setItemEditing: (id, editing) =>
    set((s) => {
      const next = { ...s.editingItemIds };
      if (editing) next[id] = true;
      else delete next[id];
      return { editingItemIds: next };
    }),

  setConnectFeedback: (msg) => set({ connectFeedback: msg }),
}));

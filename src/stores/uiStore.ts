import { create } from 'zustand';

interface UndoEntry {
  items: unknown[];
  connections: unknown[];
}

interface UiState {
  connectMode: boolean;
  armedPinId: string | null;
  searchQuery: string;
  activeTags: string[];
  showTagFilter: boolean;
  zoom: number;
  panX: number;
  panY: number;
  undoStack: UndoEntry[];
  redoStack: UndoEntry[];
  hintVisible: boolean;

  setConnectMode: (mode: boolean) => void;
  setArmedPin: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
  toggleTag: (tag: string) => void;
  setShowTagFilter: (show: boolean) => void;
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  pushUndo: (entry: UndoEntry) => void;
  popUndo: () => UndoEntry | null;
  pushRedo: (entry: UndoEntry) => void;
  popRedo: () => UndoEntry | null;
  clearRedo: () => void;
  setHintVisible: (visible: boolean) => void;
}

export const useUiStore = create<UiState>((set, get) => ({
  connectMode: false,
  armedPinId: null,
  searchQuery: '',
  activeTags: [],
  showTagFilter: false,
  zoom: 1,
  panX: 0,
  panY: 0,
  undoStack: [],
  redoStack: [],
  hintVisible: false,

  setConnectMode: (mode) => set({ connectMode: mode, armedPinId: null }),

  setArmedPin: (id) => set({ armedPinId: id }),

  setSearchQuery: (q) => set({ searchQuery: q }),

  toggleTag: (tag) =>
    set((state) => ({
      activeTags: state.activeTags.includes(tag)
        ? state.activeTags.filter((t) => t !== tag)
        : [...state.activeTags, tag],
    })),

  setShowTagFilter: (show) => set({ showTagFilter: show }),

  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.15, zoom)) }),

  setPan: (x, y) => set({ panX: x, panY: y }),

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

  setHintVisible: (visible) => set({ hintVisible: visible }),
}));

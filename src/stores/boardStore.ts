import { create } from 'zustand';
import type { BoardItem, Connection, BoardState, ItemType, Source } from '../types';
import { insforge, uploadPhoto } from '../lib/insforge';
import {
  nodeToBoardItem,
  edgeToConnection,
  boardItemToNodeRow,
  connectionToEdgeRow,
} from '../lib/dbMappers';
import type { DbEdge, DbNode } from '../types';
import { useUiStore } from './uiStore';
import { findDuplicateCandidates } from '../lib/dedup';
import { cancelPersist, flushAllPending } from '../lib/persistQueue';
import { enqueueWrite } from '../lib/writeQueue';

const UID = () => crypto.randomUUID();

const RESEARCH_TYPES = new Set(['person', 'organization', 'role', 'event', 'artifact', 'skill', 'location']);

function applyItemPatch(item: BoardItem, data: Partial<BoardItem>): BoardItem {
  const next = { ...item, ...data, updatedAt: new Date().toISOString() };
  const props = { ...(item.properties ?? {}), ...(data.properties ?? {}) };

  if (data.text !== undefined && item.type === 'note') {
    props.text = data.text;
  }
  if (item.type === 'card') {
    if (data.tag !== undefined) props.tag = data.tag;
    if (data.title !== undefined) props.title = data.title;
    if (data.body !== undefined) props.body = data.body;
  }
  if (item.type === 'photo') {
    if (data.name !== undefined) props.name = data.name;
    if (data.role !== undefined) props.role = data.role;
    if (data.imgUrl !== undefined || data.img !== undefined) {
      delete props._legacy_img;
    }
  }
  if (RESEARCH_TYPES.has(item.type)) {
    if (data.title !== undefined) {
      props.name = data.title;
      if (item.type === 'role' || item.type === 'event') props.title = data.title;
    }
    if (data.body !== undefined) props.body = data.body;
  }

  next.properties = props;
  return next;
}

function mergeRemoteConnections(local: Connection[], remote: Connection[]): Connection[] {
  const merged = new Map(remote.map((c) => [c.id, c]));
  for (const c of local) {
    if (!merged.has(c.id)) merged.set(c.id, c);
  }
  return [...merged.values()];
}

function mergeRemoteItems(local: BoardItem[], remote: BoardItem[]): BoardItem[] {
  const editing = useUiStore.getState().editingItemIds;
  const localById = new Map(local.map((i) => [i.id, i]));

  return remote.map((remoteItem) => {
    if (editing[remoteItem.id]) {
      return localById.get(remoteItem.id) ?? remoteItem;
    }
    const localItem = localById.get(remoteItem.id);
    if (!localItem) return remoteItem;
    const localTs = new Date(localItem.updatedAt).getTime();
    const remoteTs = new Date(remoteItem.updatedAt).getTime();
    return localTs > remoteTs ? localItem : remoteItem;
  });
}

function localKey(userId: string, boardId: string) {
  return `caseboard:${userId}:${boardId}`;
}

function saveLocal(userId: string, boardId: string, state: BoardState) {
  try {
    localStorage.setItem(localKey(userId, boardId), JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function loadLocal(userId: string, boardId: string): BoardState | null {
  try {
    const raw = localStorage.getItem(localKey(userId, boardId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.items) return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function pushUndoSnapshot(items: BoardItem[], connections: Connection[]) {
  useUiStore.getState().pushUndo({
    items: structuredClone(items),
    connections: structuredClone(connections),
  });
  useUiStore.getState().clearRedo();
}

interface BoardStoreState {
  items: BoardItem[];
  connections: Connection[];
  boardId: string | null;
  boardName: string;
  workspaceId: string | null;
  syncStatus: string;
  loading: boolean;
  selectedItemId: string | null;
  selectedConnectionId: string | null;
  duplicateCandidate: BoardItem | null;
  pollTimer: ReturnType<typeof setInterval> | null;

  setSelectedItemId: (id: string | null) => void;
  setSelectedConnectionId: (id: string | null) => void;
  clearDuplicateCandidate: () => void;
  addItem: (type: ItemType, extra?: Partial<BoardItem>) => Promise<BoardItem>;
  updateItem: (id: string, data: Partial<BoardItem>) => void;
  persistItem: (id: string) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  addConnection: (from: string, to: string, meta?: Partial<Connection>) => Promise<boolean>;
  updateConnection: (id: string, data: Partial<Connection>) => Promise<void>;
  removeConnection: (id: string) => Promise<void>;
  loadBoard: (boardId: string, userId: string) => Promise<void>;
  saveBoardMeta: (name: string) => Promise<void>;
  resetBoard: () => Promise<void>;
  mergeItems: (keepId: string, removeId: string) => Promise<void>;
  uploadItemPhoto: (itemId: string, blob: Blob, userId: string) => Promise<void>;
  startPolling: (boardId: string, userId: string) => void;
  stopPolling: () => void;
  flushBoard: () => Promise<void>;
  undo: () => void;
  redo: () => void;
}

export const useBoardStore = create<BoardStoreState>((set, get) => ({
  items: [],
  connections: [],
  boardId: null,
  boardName: 'Untitled Board',
  workspaceId: null,
  syncStatus: 'Ready',
  loading: false,
  selectedItemId: null,
  selectedConnectionId: null,
  duplicateCandidate: null,
  pollTimer: null,

  setSelectedItemId: (id) => set({ selectedItemId: id, selectedConnectionId: null }),
  setSelectedConnectionId: (id) => set({ selectedConnectionId: id, selectedItemId: null }),
  clearDuplicateCandidate: () => set({ duplicateCandidate: null }),

  addItem: async (type, extra = {}) => {
    const state = get();
    if (!state.boardId) throw new Error('No board loaded');
    const now = new Date().toISOString();
    const item: BoardItem = {
      id: UID(),
      type,
      x: 100 + (state.items.length % 5) * 30,
      y: 100 + (state.items.length % 5) * 30,
      zIndex: state.items.length + 10,
      createdAt: now,
      updatedAt: now,
      tags: [],
      sources: [],
      properties: {},
      ...extra,
    };

    pushUndoSnapshot(state.items, state.connections);
    set((s) => ({ items: [...s.items, item], syncStatus: 'Saving...' }));

    const row = boardItemToNodeRow(item, state.boardId);
    const { error } = await insforge.database.from('nodes').insert([row]);
    if (error) {
      console.error('addItem failed:', error.message, item.id);
      set({ syncStatus: `Save failed: ${error.message}` });
    } else {
      set({ syncStatus: 'Saved' });
    }

    const dupes = findDuplicateCandidates(get().items, item);
    if (dupes.length > 0) {
      set({ duplicateCandidate: dupes[0] });
    }

    return item;
  },

  updateItem: (id, data) => {
    set((s) => {
      const items = s.items.map((item) =>
        item.id === id ? applyItemPatch(item, data) : item
      );
      const userId = localStorage.getItem('last_user_id') ?? '';
      if (userId && s.boardId) {
        saveLocal(userId, s.boardId, { items, connections: s.connections });
      }
      return { items };
    });
  },

  persistItem: async (id) => {
    return enqueueWrite(async () => {
      const state = get();
      if (!state.boardId) return;
      const item = state.items.find((i) => i.id === id);
      if (!item) return;
      cancelPersist(id);
      set({ syncStatus: 'Saving...' });
      const row = boardItemToNodeRow({ ...item, updatedAt: new Date().toISOString() }, state.boardId);
      const { id: _id, board_id: _bid, created_at: _ca, ...patch } = row;
      const { error } = await insforge.database.from('nodes').update(patch).eq('id', id);
      const userId = localStorage.getItem('last_user_id') ?? '';
      if (userId) {
        saveLocal(userId, state.boardId, { items: state.items, connections: state.connections });
      }
      if (error) {
        console.error('persistItem failed:', error.message, id);
        set({ syncStatus: `Save failed: ${error.message}` });
      } else {
        set({ syncStatus: 'Saved' });
      }
    });
  },

  deleteItem: async (id) => {
    const state = get();
    pushUndoSnapshot(state.items, state.connections);
    set((s) => ({
      items: s.items.filter((i) => i.id !== id),
      connections: s.connections.filter((c) => c.from !== id && c.to !== id),
      selectedItemId: s.selectedItemId === id ? null : s.selectedItemId,
      selectedConnectionId: s.connections.some((c) => c.id === s.selectedConnectionId && (c.from === id || c.to === id))
        ? null
        : s.selectedConnectionId,
      syncStatus: 'Saving...',
    }));
    const { error } = await insforge.database.from('nodes').delete().eq('id', id);
    if (error) console.error('deleteItem failed:', error.message, id);
    set({ syncStatus: error ? `Save failed: ${error.message}` : 'Saved' });
  },

  addConnection: async (from, to, meta = {}) => {
    const state = get();
    if (!state.boardId) return false;
    if (from === to) return false;
    const conn: Connection = {
      id: UID(),
      from,
      to,
      relationshipType: meta.relationshipType ?? 'related',
      confidence: meta.confidence ?? 'confirmed',
      ...meta,
    };
    pushUndoSnapshot(state.items, state.connections);
    set((s) => ({ connections: [...s.connections, conn], syncStatus: 'Saving...' }));
    const row = connectionToEdgeRow(conn, state.boardId);
    const { error } = await enqueueWrite(async () =>
      insforge.database.from('edges').insert([row])
    );
    if (error) console.error('addConnection failed:', error.message);
    set({ syncStatus: error ? `Save failed: ${error.message}` : 'Saved' });
    return true;
  },

  updateConnection: async (id, data) => {
    const state = get();
    if (!state.boardId) return;
    set((s) => ({
      connections: s.connections.map((c) => (c.id === id ? { ...c, ...data } : c)),
      syncStatus: 'Saving...',
    }));
    const conn = get().connections.find((c) => c.id === id);
    if (!conn) return;
    const patch = {
      relationship_type: conn.relationshipType ?? 'related',
      confidence: conn.confidence ?? 'confirmed',
      start_date: conn.startDate ?? '',
      end_date: conn.endDate ?? '',
      properties: conn.properties ?? {},
      sources: conn.sources ?? [],
      updated_at: new Date().toISOString(),
    };
    const { error } = await insforge.database.from('edges').update(patch).eq('id', id);
    if (error) console.error('updateConnection failed:', error.message, id);
    set({ syncStatus: error ? `Save failed: ${error.message}` : 'Saved' });
  },

  removeConnection: async (id) => {
    pushUndoSnapshot(get().items, get().connections);
    set((s) => ({
      connections: s.connections.filter((c) => c.id !== id),
      selectedConnectionId: s.selectedConnectionId === id ? null : s.selectedConnectionId,
      syncStatus: 'Saving...',
    }));
    const { error } = await insforge.database.from('edges').delete().eq('id', id);
    if (error) console.error('removeConnection failed:', error.message, id);
    set({ syncStatus: error ? `Save failed: ${error.message}` : 'Saved' });
  },

  loadBoard: async (boardId, userId) => {
    set({ loading: true, syncStatus: 'Loading...', boardId });
    localStorage.setItem('last_user_id', userId);

    try {
      const [boardRes, nodesRes, edgesRes] = await Promise.all([
        insforge.database.from('boards').select('*').eq('id', boardId).single(),
        insforge.database.from('nodes').select('*').eq('board_id', boardId),
        insforge.database.from('edges').select('*').eq('board_id', boardId),
      ]);

      if (boardRes.data) {
        const b = boardRes.data as Record<string, unknown>;
        set({
          boardName: b.name as string,
          workspaceId: b.workspace_id as string,
        });
      }

      const items = (nodesRes.data ?? []).map((n) => nodeToBoardItem(n as DbNode));
      const connections = (edgesRes.data ?? []).map((e) => edgeToConnection(e as DbEdge));

      set({ items, connections, syncStatus: 'Synced', loading: false });
      saveLocal(userId, boardId, { items, connections });

      // Migrate legacy base64 photos to storage — one at a time
      void (async () => {
        for (const item of items) {
          const legacy =
            (item.properties?._legacy_img as string | undefined) ??
            (item.img?.startsWith('data:') ? item.img : undefined);
          const needsUpload =
            item.type === 'photo' &&
            legacy?.startsWith('data:') &&
            !item.imgUrl?.startsWith('http');
          if (!needsUpload || !userId || !legacy) continue;
          try {
            const blob = await fetch(legacy).then((r) => r.blob());
            await get().uploadItemPhoto(item.id, blob, userId);
          } catch (err) {
            console.error('legacy photo migration failed', item.id, err);
          }
        }
      })();
    } catch {
      const local = loadLocal(userId, boardId);
      if (local) {
        set({ items: local.items, connections: local.connections, syncStatus: 'Offline — cached' });
      }
      set({ loading: false });
    }
  },

  saveBoardMeta: async (name) => {
    const { boardId } = get();
    if (!boardId) return;
    set({ boardName: name, syncStatus: 'Saving...' });
    await insforge.database.from('boards').update({ name }).eq('id', boardId);
    set({ syncStatus: 'Saved' });
  },

  resetBoard: async () => {
    const state = get();
    if (!state.boardId) return;
    pushUndoSnapshot(state.items, state.connections);
    for (const item of state.items) {
      await insforge.database.from('nodes').delete().eq('id', item.id);
    }
    set({ items: [], connections: [], syncStatus: 'Saved' });
  },

  mergeItems: async (keepId, removeId) => {
    const state = get();
    const keep = state.items.find((i) => i.id === keepId);
    const remove = state.items.find((i) => i.id === removeId);
    if (!keep || !remove) return;

    const mergedProps = { ...remove.properties, ...keep.properties };
    const mergedTags = [...new Set([...(keep.tags ?? []), ...(remove.tags ?? [])])];
    const mergedSources = [...(keep.sources ?? []), ...(remove.sources ?? [])];

    await get().updateItem(keepId, {
      properties: mergedProps,
      tags: mergedTags,
      sources: mergedSources as Source[],
    });
    await get().persistItem(keepId);

    const rewired = state.connections.map((c) => ({
      ...c,
      from: c.from === removeId ? keepId : c.from,
      to: c.to === removeId ? keepId : c.to,
    }));
    set({ connections: rewired.filter((c) => c.from !== c.to) });
    for (const c of rewired) {
      if (c.from !== c.to) await get().updateConnection(c.id, c);
    }
    await get().deleteItem(removeId);
    set({ duplicateCandidate: null });
  },

  uploadItemPhoto: async (itemId, blob, userId) => {
    const state = get();
    if (!state.boardId) return;
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;
    cancelPersist(itemId);
    set({ syncStatus: 'Uploading...' });
    try {
      const { url, key } = await uploadPhoto(userId, state.boardId, itemId, blob);
      const props: Record<string, unknown> = { ...(item.properties ?? {}), img_key: key };
      delete props._legacy_img;
      get().updateItem(itemId, { imgUrl: url, img: url, properties: props });
      await get().persistItem(itemId);
      set({ syncStatus: 'Saved' });
    } catch (err) {
      console.error('uploadItemPhoto failed:', itemId, err);
      set({ syncStatus: 'Upload failed' });
    }
  },

  startPolling: (boardId, userId) => {
    get().stopPolling();
    const timer = setInterval(async () => {
      const current = get();
      if (current.boardId !== boardId) return;
      if (
        current.syncStatus === 'Saving...' ||
        current.syncStatus === 'Uploading...' ||
        Object.keys(useUiStore.getState().editingItemIds).length > 0
      ) {
        return;
      }
      const [nodesRes, edgesRes] = await Promise.all([
        insforge.database.from('nodes').select('*').eq('board_id', boardId),
        insforge.database.from('edges').select('*').eq('board_id', boardId),
      ]);
      if (nodesRes.data) {
        const remoteItems = nodesRes.data.map((n) => nodeToBoardItem(n as DbNode));
        const items = mergeRemoteItems(current.items, remoteItems);
        const remoteConnections = (edgesRes.data ?? []).map((e) => edgeToConnection(e as DbEdge));
        const connections = mergeRemoteConnections(current.connections, remoteConnections);
        set({ items, connections, syncStatus: 'Synced' });
        saveLocal(userId, boardId, { items, connections });
      }
    }, 8000);
    set({ pollTimer: timer });
  },

  stopPolling: () => {
    const t = get().pollTimer;
    if (t) clearInterval(t);
    set({ pollTimer: null });
  },

  flushBoard: async () => {
    await flushAllPending();
  },

  undo: () => {
    const entry = useUiStore.getState().popUndo();
    if (!entry) return;
    const state = get();
    useUiStore.getState().pushRedo({
      items: structuredClone(state.items),
      connections: structuredClone(state.connections),
    });
    set({
      items: entry.items as BoardItem[],
      connections: entry.connections as Connection[],
    });
  },

  redo: () => {
    const entry = useUiStore.getState().popRedo();
    if (!entry) return;
    const state = get();
    useUiStore.getState().pushUndo({
      items: structuredClone(state.items),
      connections: structuredClone(state.connections),
    });
    set({
      items: entry.items as BoardItem[],
      connections: entry.connections as Connection[],
    });
  },
}));

import { useEffect, useState } from 'react';
import { useBoardStore } from '../../stores/boardStore';
import type { BoardItem, Connection, Source } from '../../types';
import { RELATIONSHIP_TYPES } from '../../types';
import { schedulePersist } from '../../lib/persistQueue';
import { useUiStore } from '../../stores/uiStore';

interface InspectorPanelProps {
  mobile?: boolean;
}

export default function InspectorPanel({ mobile }: InspectorPanelProps) {
  const selectedItemId = useBoardStore((s) => s.selectedItemId);
  const selectedConnectionId = useBoardStore((s) => s.selectedConnectionId);
  const items = useBoardStore((s) => s.items);
  const connections = useBoardStore((s) => s.connections);
  const updateItem = useBoardStore((s) => s.updateItem);
  const persistItem = useBoardStore((s) => s.persistItem);
  const setSelectedItemId = useBoardStore((s) => s.setSelectedItemId);
  const setSelectedConnectionId = useBoardStore((s) => s.setSelectedConnectionId);
  const deleteItem = useBoardStore((s) => s.deleteItem);
  const removeConnection = useBoardStore((s) => s.removeConnection);
  const updateConnection = useBoardStore((s) => s.updateConnection);
  const setItemEditing = useUiStore((s) => s.setItemEditing);

  const item = items.find((i) => i.id === selectedItemId);
  const connection = connections.find((c) => c.id === selectedConnectionId);

  const [source, setSource] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [sources, setSources] = useState<Source[]>([]);

  useEffect(() => {
    if (!item) return;
    setSource(item.source ?? '');
    setTagsText((item.tags ?? []).join(', '));
    setSources(item.sources ?? []);
  }, [item?.id]);

  const panelClass = mobile
    ? 'md:hidden fixed bottom-0 left-0 right-0 max-h-[55vh] overflow-y-auto z-40 rounded-t-xl border-t safe-bottom'
    : 'absolute top-0 right-0 w-72 h-full border-l';

  if (connection) {
    const fromItem = items.find((i) => i.id === connection.from);
    const toItem = items.find((i) => i.id === connection.to);
    const label = (i: typeof fromItem) =>
      i?.title ?? i?.name ?? i?.text ?? i?.id.slice(0, 8) ?? '?';

    return (
      <aside className={`${panelClass} bg-cork-mid border-cork-gold/40 border shadow-xl p-3`}>
        <div className="flex justify-between items-center mb-3">
          <span className="text-cork-gold text-xs font-bold font-[monospace] uppercase">Connection</span>
          <button
            onClick={() => setSelectedConnectionId(null)}
            aria-label="Close connection inspector"
            className="text-cork-gold min-w-[44px] min-h-[44px] btn-focus"
          >
            ×
          </button>
        </div>
        <p className="text-xs text-cork-gold/70 mb-1">From</p>
        <p className="text-sm text-cork-gold font-bold mb-2">{label(fromItem)}</p>
        <p className="text-xs text-cork-gold/70 mb-1">To</p>
        <p className="text-sm text-cork-gold font-bold mb-3">{label(toItem)}</p>

        <label className="text-xs text-cork-gold/70 block mb-1">Relationship</label>
        <select
          value={connection.relationshipType ?? 'related'}
          onChange={(e) => updateConnection(connection.id, { relationshipType: e.target.value })}
          className="w-full mb-3 px-2 py-2 text-xs bg-cork-dark text-cork-gold border border-cork-gold/30 rounded min-h-[44px]"
        >
          {RELATIONSHIP_TYPES.map((t) => (
            <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
          ))}
        </select>

        <label className="text-xs text-cork-gold/70 block mb-1">Confidence</label>
        <select
          value={connection.confidence ?? 'confirmed'}
          onChange={(e) =>
            updateConnection(connection.id, { confidence: e.target.value as Connection['confidence'] })
          }
          className="w-full mb-4 px-2 py-2 text-xs bg-cork-dark text-cork-gold border border-cork-gold/30 rounded min-h-[44px]"
        >
          <option value="confirmed">Confirmed</option>
          <option value="suspected">Suspected</option>
          <option value="unverified">Unverified</option>
        </select>

        <button
          onClick={() => removeConnection(connection.id)}
          className="w-full py-2 text-xs text-cork-red border border-cork-red/40 rounded min-h-[44px] btn-focus"
        >
          Remove connection
        </button>
      </aside>
    );
  }

  if (!item) return null;

  const linked = connections.filter((c) => c.from === item.id || c.to === item.id);

  const commit = (patch: Partial<BoardItem>) => {
    updateItem(item.id, patch);
    schedulePersist(item.id);
  };

  const addSource = () => {
    const next = [...sources, { url: '', note: '', confidence: 'confirmed' as const }];
    setSources(next);
    commit({ sources: next });
  };

  return (
    <aside className={`${panelClass} bg-cork-mid border-cork-gold/40 border shadow-xl p-3`}>
      <div className="flex justify-between items-center mb-3">
        <span className="text-cork-gold text-xs font-bold font-[monospace] uppercase">{item.type}</span>
        <button onClick={() => setSelectedItemId(null)} aria-label="Close inspector" className="text-cork-gold min-w-[44px] min-h-[44px] btn-focus">×</button>
      </div>

      <label className="text-xs text-cork-gold/70 block mb-1">Source</label>
      <input
        value={source}
        onChange={(e) => {
          setSource(e.target.value);
          updateItem(item.id, { source: e.target.value });
          schedulePersist(item.id);
        }}
        onFocus={() => setItemEditing(item.id, true)}
        onBlur={() => {
          setItemEditing(item.id, false);
          void persistItem(item.id);
        }}
        className="w-full mb-3 px-2 py-1 text-xs bg-cork-dark text-cork-gold border border-cork-gold/30 rounded"
        placeholder="Where did this info come from?"
      />

      <label className="text-xs text-cork-gold/70 block mb-1">Tags (comma-separated)</label>
      <input
        value={tagsText}
        onChange={(e) => {
          setTagsText(e.target.value);
          updateItem(item.id, {
            tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
          });
          schedulePersist(item.id);
        }}
        onFocus={() => setItemEditing(item.id, true)}
        onBlur={() => {
          setItemEditing(item.id, false);
          void persistItem(item.id);
        }}
        className="w-full mb-3 px-2 py-1 text-xs bg-cork-dark text-cork-gold border border-cork-gold/30 rounded"
      />

      <div className="text-xs text-cork-gold/50 mb-3">
        Created {new Date(item.createdAt).toLocaleString()}
        <br />
        Updated {new Date(item.updatedAt).toLocaleString()}
      </div>

      <div className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-cork-gold/70">Sources</span>
          <button onClick={addSource} className="text-xs text-cork-gold">+ Add</button>
        </div>
        {sources.map((src, i) => (
          <div key={i} className="mb-2 p-2 bg-cork-dark/50 rounded text-xs">
            <input
              value={src.url}
              placeholder="URL"
              onChange={(e) => {
                const next = [...sources];
                next[i] = { ...next[i], url: e.target.value };
                setSources(next);
                updateItem(item.id, { sources: next });
                schedulePersist(item.id);
              }}
              onFocus={() => setItemEditing(item.id, true)}
              onBlur={() => {
                setItemEditing(item.id, false);
                void persistItem(item.id);
              }}
              className="w-full mb-1 px-1 py-0.5 bg-transparent text-cork-gold border-b border-cork-gold/20"
            />
            <input
              value={src.note ?? ''}
              placeholder="Note"
              onChange={(e) => {
                const next = [...sources];
                next[i] = { ...next[i], note: e.target.value };
                setSources(next);
                updateItem(item.id, { sources: next });
                schedulePersist(item.id);
              }}
              onFocus={() => setItemEditing(item.id, true)}
              onBlur={() => {
                setItemEditing(item.id, false);
                void persistItem(item.id);
              }}
              className="w-full px-1 py-0.5 bg-transparent text-cork-gold/80"
            />
          </div>
        ))}
      </div>

      <div className="mb-3">
        <span className="text-xs text-cork-gold/70 block mb-1">Connections ({linked.length})</span>
        {linked.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedConnectionId(c.id)}
            className="w-full text-left mb-2 btn-focus"
          >
            <ConnectionRow conn={c} items={items} currentId={item.id} />
          </button>
        ))}
      </div>

      <button
        onClick={() => deleteItem(item.id)}
        className="w-full py-2 text-xs text-cork-red border border-cork-red/40 rounded min-h-[44px] btn-focus"
      >
        Delete item
      </button>
    </aside>
  );
}

function ConnectionRow({
  conn,
  items,
  currentId,
}: {
  conn: Connection;
  items: BoardItem[];
  currentId: string;
}) {
  const otherId = conn.from === currentId ? conn.to : conn.from;
  const other = items.find((i) => i.id === otherId);

  return (
    <div className="text-xs text-cork-gold p-2 bg-cork-dark/30 rounded hover:bg-cork-dark/50">
      <div className="font-bold">→ {other?.title ?? other?.name ?? other?.text ?? otherId.slice(0, 8)}</div>
      <div className="text-cork-gold/70 mt-0.5 capitalize">
        {(conn.relationshipType ?? 'related').replace(/_/g, ' ')} · {conn.confidence ?? 'confirmed'}
      </div>
    </div>
  );
}

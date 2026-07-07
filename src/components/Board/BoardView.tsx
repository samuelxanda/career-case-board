import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useBoardStore } from '../../stores/boardStore';
import { useUiStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import BoardCanvas from '../Board/BoardCanvas';
import InspectorPanel from '../Inspector/InspectorPanel';
import AppShell from '../Layout/AppShell';
import { exportBoardJson, exportBoardCsv, exportCanvasPng } from '../../lib/export';
import { flushAllPending } from '../../lib/persistQueue';
import type { ItemType } from '../../types';
import { RELATIONSHIP_TYPES } from '../../types';
import { ConnectIcon } from '../ui/icons';

const QuickCaptureDialog = lazy(() => import('../Capture/QuickCaptureDialog'));

const btnBase =
  'rounded px-2 py-2 text-xs font-bold shadow min-h-[44px] whitespace-nowrap font-[monospace] active:translate-y-[1px] btn-focus';

const BASIC_TYPES: ItemType[] = ['note', 'card', 'photo'];
const RESEARCH_TYPES: ItemType[] = [
  'person', 'organization', 'role', 'event', 'artifact', 'skill', 'location',
];

export default function BoardView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaceId, boardId } = useParams<{ workspaceId: string; boardId: string }>();
  const userId = useAuthStore((s) => s.userId);
  const boardName = useBoardStore((s) => s.boardName);
  const syncStatus = useBoardStore((s) => s.syncStatus);
  const items = useBoardStore((s) => s.items);
  const connections = useBoardStore((s) => s.connections);
  const addItem = useBoardStore((s) => s.addItem);
  const loadBoard = useBoardStore((s) => s.loadBoard);
  const flushBoard = useBoardStore((s) => s.flushBoard);
  const stopPolling = useBoardStore((s) => s.stopPolling);
  const startPolling = useBoardStore((s) => s.startPolling);
  const resetBoard = useBoardStore((s) => s.resetBoard);
  const undo = useBoardStore((s) => s.undo);
  const setSelectedItemId = useBoardStore((s) => s.setSelectedItemId);
  const duplicateCandidate = useBoardStore((s) => s.duplicateCandidate);
  const mergeItems = useBoardStore((s) => s.mergeItems);
  const clearDuplicateCandidate = useBoardStore((s) => s.clearDuplicateCandidate);
  const connectMode = useUiStore((s) => s.connectMode);
  const setConnectMode = useUiStore((s) => s.setConnectMode);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const setArmedPin = useUiStore((s) => s.setArmedPin);
  const connectFeedback = useUiStore((s) => s.connectFeedback);
  const pendingRelType = useUiStore((s) => s.pendingRelType);
  const setPendingRelType = useUiStore((s) => s.setPendingRelType);
  const pendingConfidence = useUiStore((s) => s.pendingConfidence);
  const setPendingConfidence = useUiStore((s) => s.setPendingConfidence);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const hideUnverified = useUiStore((s) => s.hideUnverified);
  const setHideUnverified = useUiStore((s) => s.setHideUnverified);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showCapture, setShowCapture] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [undoToast, setUndoToast] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const isOffline = /offline|locally/i.test(syncStatus);

  useEffect(() => {
    if (!boardId || !userId) return;
    void loadBoard(boardId, userId);
    startPolling(boardId, userId);
    return () => stopPolling();
  }, [boardId, userId, loadBoard, startPolling, stopPolling]);

  useEffect(() => {
    const selectId = (location.state as { selectItemId?: string } | null)?.selectItemId;
    if (selectId) setSelectedItemId(selectId);
  }, [location.state, setSelectedItemId]);

  const handleAdd = useCallback(
    async (type: ItemType) => {
      const defaults: Record<string, Partial<import('../../types').BoardItem>> = {
        note: { text: 'New note...' },
        card: { tag: 'TAG', title: 'Title', body: 'Notes...' },
        photo: { name: 'Name / Title', role: 'role / description' },
        person: { title: 'Person name', body: 'Bio...', properties: { name: 'Person name' } },
        organization: { title: 'Organization', body: 'Details...', properties: { name: 'Organization' } },
        role: { title: 'Job title', body: '', properties: { start_date: '', end_date: '' } },
        event: { title: 'Event', body: '', properties: { start_date: '' } },
        artifact: { title: 'Link / document', body: '' },
        skill: { title: 'Skill', body: '' },
        location: { title: 'Location', body: '' },
      };
      await addItem(type, defaults[type] ?? {});
      setShowAddMenu(false);
    },
    [addItem]
  );

  const handleUndo = useCallback(() => {
    undo();
    setUndoToast(true);
    window.setTimeout(() => setUndoToast(false), 2000);
  }, [undo]);

  const goTimeline = () => {
    if (workspaceId && boardId) {
      navigate(`/workspace/${workspaceId}/board/${boardId}/timeline`);
    }
  };

  useEffect(() => {
    const flush = () => { void flushAllPending(); };
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      void flushBoard();
    };
  }, [flushBoard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo]);

  const moreActions = (
    <>
      <button onClick={() => { setShowCapture(true); setShowMoreMenu(false); }} className="block w-full text-left px-3 py-2 text-xs text-cork-gold min-h-[44px] btn-focus">Capture</button>
      <button onClick={() => { goTimeline(); setShowMoreMenu(false); }} className="block w-full text-left px-3 py-2 text-xs text-cork-gold min-h-[44px] btn-focus">Timeline</button>
      <button onClick={() => { setShowExport(true); setShowMoreMenu(false); }} className="block w-full text-left px-3 py-2 text-xs text-cork-gold min-h-[44px] btn-focus">Export</button>
      <button
        onClick={() => {
          setShowMoreMenu(false);
          if (window.confirm('Clear the whole board?')) resetBoard();
        }}
        className="block w-full text-left px-3 py-2 text-xs text-cork-red min-h-[44px] btn-focus"
      >
        Reset board
      </button>
    </>
  );

  return (
    <AppShell title={boardName} showBack>
      <div className="flex flex-col h-[calc(100dvh-48px)] relative">
        {/* Desktop toolbar */}
        <div className="hidden md:flex bg-gradient-to-b from-cork-mid to-cork-toolbar px-2 py-1.5 gap-1 items-center flex-wrap z-30">
          <ToolbarButtons
            onAdd={() => setShowAddMenu(!showAddMenu)}
            connectActive={connectMode || armedPinId !== null}
            onToggleConnect={() => {
              if (armedPinId) {
                setArmedPin(null);
                setConnectMode(false);
              } else {
                setConnectMode(!connectMode);
              }
            }}
            onUndo={handleUndo}
            onReset={() => { if (window.confirm('Clear the whole board?')) resetBoard(); }}
            onCapture={() => setShowCapture(true)}
            onTimeline={goTimeline}
            onExport={() => setShowExport(!showExport)}
          />
          {(connectMode || armedPinId) && (
            <LinkOptions
              pendingRelType={pendingRelType}
              setPendingRelType={setPendingRelType}
              pendingConfidence={pendingConfidence}
              setPendingConfidence={setPendingConfidence}
            />
          )}
          {armedPinId && (
            <span className="text-xs text-cork-gold font-bold">
              → tap target pin
            </span>
          )}
          {connectFeedback && (
            <span className="text-xs text-cork-red font-bold">{connectFeedback}</span>
          )}
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search..."
            aria-label="Search board"
            className="ml-auto px-2 py-1 text-xs bg-cork-dark text-cork-gold border border-cork-gold/30 rounded w-48 min-h-[44px]"
          />
          <label className="text-xs text-cork-gold flex items-center gap-1">
            <input
              type="checkbox"
              checked={hideUnverified}
              onChange={(e) => setHideUnverified(e.target.checked)}
            />
            Hide unverified
          </label>
          <SyncBadge status={syncStatus} />
        </div>

        {showAddMenu && (
          <AddMenu onAdd={handleAdd} onClose={() => setShowAddMenu(false)} className="hidden md:block absolute top-12 left-2 z-50" />
        )}
        {showExport && (
          <ExportMenu boardName={boardName} items={items} connections={connections} canvasRef={canvasRef} onClose={() => setShowExport(false)} className="hidden md:block absolute top-12 right-2 z-50" />
        )}

        <div ref={canvasRef} className="flex-1 relative overflow-hidden">
          <BoardCanvas />
          <div className="hidden md:block absolute top-0 right-0 bottom-0 w-72 pointer-events-none z-10">
            <div className="pointer-events-auto h-full">
              <InspectorPanel />
            </div>
          </div>
        </div>

        {(connectMode || armedPinId) && (
          <div className="md:hidden px-2 py-1 bg-cork-dark/80 flex flex-wrap gap-2 items-center z-20">
            <LinkOptions
              pendingRelType={pendingRelType}
              setPendingRelType={setPendingRelType}
              pendingConfidence={pendingConfidence}
              setPendingConfidence={setPendingConfidence}
            />
            {armedPinId && <span className="text-xs text-cork-gold font-bold">→ tap target pin</span>}
            {connectFeedback && <span className="text-xs text-cork-red font-bold">{connectFeedback}</span>}
          </div>
        )}

        {/* Mobile toolbar — primary actions only */}
        <div className="md:hidden safe-bottom bg-gradient-to-t from-cork-mid to-cork-toolbar px-2 py-1 flex gap-1 items-center z-30">
          <button onClick={() => setShowAddMenu(!showAddMenu)} className={`${btnBase} flex-1 bg-cork-gold text-cork-dark`}>+ Add</button>
          <button
            onClick={() => {
              if (armedPinId) {
                setArmedPin(null);
                setConnectMode(false);
              } else {
                setConnectMode(!connectMode);
              }
            }}
            aria-label="Link options"
            aria-pressed={connectMode || armedPinId !== null}
            className={`${btnBase} flex-1 flex items-center justify-center gap-1 ${connectMode || armedPinId ? 'bg-cork-red text-white' : 'bg-cork-gold text-cork-dark'}`}
          >
            <ConnectIcon />
            <span className="sr-only">Link</span>
          </button>
          <button onClick={handleUndo} className={`${btnBase} flex-1 bg-cork-dark text-cork-gold border border-cork-gold/30`}>Undo</button>
          <div className="relative">
            <button onClick={() => setShowMoreMenu(!showMoreMenu)} aria-label="More actions" aria-expanded={showMoreMenu} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30 min-w-[44px]`}>⋯</button>
            {showMoreMenu && (
              <div className="absolute bottom-full right-0 mb-1 bg-cork-mid border border-cork-gold rounded-lg p-1 shadow-xl min-w-[140px] z-50">
                {moreActions}
              </div>
            )}
          </div>
        </div>

        {showAddMenu && (
          <AddMenu onAdd={handleAdd} onClose={() => setShowAddMenu(false)} className="md:hidden fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-2 right-2 z-50" />
        )}
        {showExport && (
          <ExportMenu boardName={boardName} items={items} connections={connections} canvasRef={canvasRef} onClose={() => setShowExport(false)} className="md:hidden fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-2 right-2 z-50" />
        )}

        <div className="md:hidden px-2 pb-2 safe-bottom">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search board..."
            aria-label="Search board"
            className="w-full px-3 py-2 text-sm bg-cork-dark text-cork-gold border border-cork-gold/30 rounded min-h-[44px]"
          />
        </div>

        <InspectorPanel mobile />

        {isOffline && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[60] px-3 py-1.5 rounded-full bg-cork-red text-white text-xs font-bold shadow-lg" role="status">
            {syncStatus}
          </div>
        )}

        {undoToast && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[60] px-3 py-1.5 rounded-full bg-cork-mid border border-cork-gold text-cork-gold text-xs shadow-lg" role="status" aria-live="polite">
            Undone
          </div>
        )}

        {duplicateCandidate && (
          <div className="fixed bottom-[calc(8rem+env(safe-area-inset-bottom))] md:bottom-4 left-4 right-4 md:left-auto md:right-80 bg-cork-mid border border-cork-gold p-3 rounded-lg z-50 shadow-xl">
            <p className="text-cork-gold text-xs mb-2">
              Possible duplicate: {(duplicateCandidate.properties?.name as string) ?? duplicateCandidate.title}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const latest = useBoardStore.getState().items;
                  const newest = latest[latest.length - 1];
                  if (newest) mergeItems(duplicateCandidate.id, newest.id);
                }}
                className="flex-1 py-2 text-xs bg-cork-gold text-cork-dark rounded min-h-[44px] btn-focus"
              >
                Merge
              </button>
              <button
                onClick={clearDuplicateCandidate}
                className="flex-1 py-2 text-xs border border-cork-gold text-cork-gold rounded min-h-[44px] btn-focus"
              >
                Keep separate
              </button>
            </div>
          </div>
        )}

        <Suspense fallback={null}>
          <QuickCaptureDialog open={showCapture} onClose={() => setShowCapture(false)} />
        </Suspense>
      </div>
    </AppShell>
  );
}

function ToolbarButtons({
  onAdd, connectActive, onToggleConnect, onUndo, onReset, onCapture, onTimeline, onExport,
}: {
  onAdd: () => void;
  connectActive: boolean;
  onToggleConnect: () => void;
  onUndo: () => void;
  onReset: () => void;
  onCapture: () => void;
  onTimeline: () => void;
  onExport: () => void;
}) {
  return (
    <>
      <button onClick={onAdd} className={`${btnBase} bg-cork-gold text-cork-dark`}>+ Add</button>
      <button
        onClick={onToggleConnect}
        aria-label="Link cards"
        aria-pressed={connectActive}
        title="Tap two pins to link · tap string to remove"
        className={`${btnBase} flex items-center gap-1 ${connectActive ? 'bg-cork-red text-white' : 'bg-cork-gold text-cork-dark'}`}
      >
        <ConnectIcon />
        Link
      </button>
      <button onClick={onUndo} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30`}>Undo</button>
      <button onClick={onCapture} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30`}>Capture</button>
      <button onClick={onTimeline} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30`}>Timeline</button>
      <button onClick={onExport} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30`}>Export</button>
      <button onClick={onReset} className={`${btnBase} bg-cork-dark text-cork-gold border border-cork-gold/30`}>Reset</button>
    </>
  );
}

function LinkOptions({
  pendingRelType, setPendingRelType, pendingConfidence, setPendingConfidence,
}: {
  pendingRelType: string;
  setPendingRelType: (t: string) => void;
  pendingConfidence: 'confirmed' | 'suspected' | 'unverified';
  setPendingConfidence: (c: 'confirmed' | 'suspected' | 'unverified') => void;
}) {
  return (
    <>
      <select
        value={pendingRelType}
        onChange={(e) => setPendingRelType(e.target.value)}
        aria-label="Link type"
        className="text-xs bg-cork-dark text-cork-gold rounded px-2 py-1 min-h-[36px]"
      >
        {RELATIONSHIP_TYPES.map((t) => (
          <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
        ))}
      </select>
      <select
        value={pendingConfidence}
        onChange={(e) => setPendingConfidence(e.target.value as typeof pendingConfidence)}
        aria-label="Confidence"
        className="text-xs bg-cork-dark text-cork-gold rounded px-2 py-1 min-h-[36px]"
      >
        <option value="confirmed">Confirmed</option>
        <option value="suspected">Suspected</option>
        <option value="unverified">Unverified</option>
      </select>
    </>
  );
}

function SyncBadge({ status }: { status: string }) {
  const warn = /offline|locally|failed/i.test(status);
  return (
    <span className={`text-xs ml-1 px-2 py-0.5 rounded-full ${warn ? 'bg-cork-red/20 text-cork-gold' : 'text-cork-gold/70'}`} role="status">
      {status}
    </span>
  );
}

function AddMenu({ onAdd, onClose, className }: { onAdd: (t: ItemType) => void; onClose: () => void; className: string }) {
  return (
    <div className={`${className} bg-cork-mid border border-cork-gold rounded-lg p-2 shadow-xl max-h-64 overflow-y-auto`}>
      <div className="text-xs text-cork-gold/70 px-2 py-1">Basic</div>
      {BASIC_TYPES.map((t) => (
        <button key={t} onClick={() => { onAdd(t); onClose(); }} className="block w-full text-left px-3 py-2 text-sm text-cork-gold hover:bg-cork-dark rounded capitalize min-h-[44px] btn-focus">
          + {t}
        </button>
      ))}
      <div className="text-xs text-cork-gold/70 px-2 py-1 mt-1">Research</div>
      {RESEARCH_TYPES.map((t) => (
        <button key={t} onClick={() => { onAdd(t); onClose(); }} className="block w-full text-left px-3 py-2 text-sm text-cork-gold hover:bg-cork-dark rounded capitalize min-h-[44px] btn-focus">
          + {t}
        </button>
      ))}
      <button onClick={onClose} className="w-full text-center text-xs text-cork-gold/70 py-2 btn-focus">Close</button>
    </div>
  );
}

function ExportMenu({
  boardName, items, connections, canvasRef, onClose, className,
}: {
  boardName: string;
  items: import('../../types').BoardItem[];
  connections: import('../../types').Connection[];
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  className: string;
}) {
  return (
    <div className={`${className} bg-cork-mid border border-cork-gold rounded-lg p-2 shadow-xl`}>
      <button onClick={() => { exportBoardJson(boardName, items, connections); onClose(); }} className="block w-full text-left px-3 py-2 text-sm text-cork-gold min-h-[44px] btn-focus">JSON</button>
      <button onClick={() => { exportBoardCsv(items, connections); onClose(); }} className="block w-full text-left px-3 py-2 text-sm text-cork-gold min-h-[44px] btn-focus">CSV</button>
      <button
        onClick={async () => {
          if (canvasRef.current) await exportCanvasPng(canvasRef.current, `${boardName}.png`);
          onClose();
        }}
        className="block w-full text-left px-3 py-2 text-sm text-cork-gold min-h-[44px] btn-focus"
      >
        PNG snapshot
      </button>
    </div>
  );
}

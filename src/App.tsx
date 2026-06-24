import { useCallback, useEffect } from 'react';
import BoardCanvas from './components/Board/BoardCanvas';
import { useBoardStore } from './stores/boardStore';
import { useUiStore } from './stores/uiStore';

const btnBase =
  'rounded px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.3)] whitespace-nowrap font-[monospace] active:translate-y-[1px] hover:brightness-110';

function App() {
  const syncStatus = useBoardStore((s) => s.syncStatus);
  const addItem = useBoardStore((s) => s.addItem);
  const saveBoard = useBoardStore((s) => s.saveBoard);
  const loadFromLocal = useBoardStore((s) => s.loadFromLocal);
  const resetBoard = useBoardStore((s) => s.resetBoard);

  const connectMode = useUiStore((s) => s.connectMode);
  const setConnectMode = useUiStore((s) => s.setConnectMode);
  const setHintVisible = useUiStore((s) => s.setHintVisible);

  useEffect(() => {
    loadFromLocal();
  }, [loadFromLocal]);

  const handleAdd = useCallback(
    (type: 'note' | 'card' | 'photo') => {
      const defaults: Record<string, Record<string, string>> = {
        note: { text: 'New note...' },
        card: { tag: 'TAG', title: 'Title', body: 'Notes...' },
        photo: { name: 'Name / Title', role: 'role / description' },
      };
      addItem(type, defaults[type]);
      saveBoard();
    },
    [addItem, saveBoard]
  );

  const handleToggleConnect = useCallback(() => {
    const next = !connectMode;
    setConnectMode(next);
    setHintVisible(next);
  }, [connectMode, setConnectMode, setHintVisible]);

  const handleReset = useCallback(() => {
    if (!window.confirm('Clear the whole board? This cannot be undone.')) return;
    resetBoard();
    saveBoard();
  }, [resetBoard, saveBoard]);

  return (
    <div className="flex flex-col h-screen bg-cork-dark overflow-hidden">
      {/* Toolbar */}
      <header className="bg-gradient-to-b from-cork-mid to-[#54341c] px-2 py-2 flex gap-1.5 items-center shadow-lg z-50 relative flex-wrap min-h-[44px]">
        <span className="text-cork-gold text-[11px] font-bold font-[monospace] tracking-wider mr-1 hidden sm:inline">
          DETECTIVE BOARD
        </span>
        <button
          onClick={() => handleAdd('photo')}
          className={`${btnBase} bg-cork-gold text-[#2b2118] border border-[#b8a064]`}
        >
          + Photo
        </button>
        <button
          onClick={() => handleAdd('note')}
          className={`${btnBase} bg-cork-gold text-[#2b2118] border border-[#b8a064]`}
        >
          + Note
        </button>
        <button
          onClick={() => handleAdd('card')}
          className={`${btnBase} bg-cork-gold text-[#2b2118] border border-[#b8a064]`}
        >
          + Card
        </button>
        <button
          onClick={handleToggleConnect}
          className={`${btnBase} border ${
            connectMode
              ? 'bg-cork-red text-white border-[#7a1812]'
              : 'bg-cork-gold text-[#2b2118] border-[#b8a064]'
          }`}
        >
          🔗 {connectMode ? 'ON' : 'OFF'}
        </button>
        <button
          onClick={handleReset}
          className={`${btnBase} bg-[#3a2a1a] text-cork-gold border border-cork-mid`}
        >
          Reset
        </button>
        <div className="ml-auto">
          <span className="text-cork-gold text-[10px] opacity-80 font-[monospace]">
            {syncStatus}
          </span>
        </div>
      </header>

      {/* Board canvas */}
      <main className="flex-1 overflow-hidden relative">
        <BoardCanvas />
      </main>
    </div>
  );
}

export default App;

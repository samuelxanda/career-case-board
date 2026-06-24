import BoardCanvas from './components/Board/BoardCanvas';
import { useBoardStore } from './stores/boardStore';
import { useUiStore } from './stores/uiStore';

function App() {
  const syncStatus = useBoardStore((s) => s.syncStatus);
  const connectMode = useUiStore((s) => s.connectMode);
  const setConnectMode = useUiStore((s) => s.setConnectMode);
  const hintVisible = useUiStore((s) => s.hintVisible);

  return (
    <div className="flex flex-col h-screen bg-cork-dark overflow-hidden">
      {/* Toolbar */}
      <header className="bg-gradient-to-b from-cork-mid to-[#54341c] px-2 py-2 flex gap-1.5 items-center shadow-lg z-50 relative flex-wrap">
        <span className="text-cork-gold text-[11px] font-bold font-[monospace] tracking-wider mr-1 hidden sm:inline">
          DETECTIVE BOARD
        </span>
        <button className="bg-cork-gold text-[#2b2118] border border-[#b8a064] rounded px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.3)] whitespace-nowrap hover:brightness-110 active:translate-y-[1px] font-[monospace]">
          + Photo
        </button>
        <button className="bg-cork-gold text-[#2b2118] border border-[#b8a064] rounded px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.3)] whitespace-nowrap hover:brightness-110 active:translate-y-[1px] font-[monospace]">
          + Note
        </button>
        <button className="bg-cork-gold text-[#2b2118] border border-[#b8a064] rounded px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.3)] whitespace-nowrap hover:brightness-110 active:translate-y-[1px] font-[monospace]">
          + Card
        </button>
        <button
          className={`rounded px-2.5 py-1.5 text-[11px] font-bold cursor-pointer shadow-[0_2px_4px_rgba(0,0,0,0.3)] whitespace-nowrap font-[monospace] active:translate-y-[1px] ${
            connectMode
              ? 'bg-cork-red text-white border-[#7a1812]'
              : 'bg-cork-gold text-[#2b2118] border border-[#b8a064]'
          }`}
          onClick={() => setConnectMode(!connectMode)}
        >
          🔗 {connectMode ? 'Connect: ON' : 'Connect: OFF'}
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

      {/* Hint */}
      {hintVisible && (
        <div className="absolute bottom-4 left-4 right-4 bg-black/55 text-cork-gold text-[11px] px-3 py-2 rounded z-20 pointer-events-none">
          Tap 'Connect', then tap two pins to string them together. Click a string to delete it.
        </div>
      )}
    </div>
  );
}

export default App;

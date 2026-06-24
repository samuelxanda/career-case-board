function App() {
  return (
    <div className="flex flex-col h-screen bg-cork-dark">
      {/* Toolbar placeholder */}
      <header className="bg-gradient-to-b from-cork-mid to-[#54341c] px-3 py-2.5 flex gap-2 items-center shadow-lg z-50 relative">
        <span className="text-cork-gold text-sm font-bold font-[monospace] tracking-wider">
          DETECTIVE BOARD
        </span>
      </header>

      {/* Canvas placeholder */}
      <main className="flex-1 overflow-hidden bg-cork-dark relative cursor-grab">
        <div className="w-full h-full bg-cork-light bg-[radial-gradient(circle_at_12px_18px,rgba(90,58,28,0.18)_1.5px,transparent_2.5px),radial-gradient(circle_at_55px_70px,rgba(90,58,28,0.15)_1.5px,transparent_2.5px),radial-gradient(circle_at_90px_30px,rgba(90,58,28,0.13)_1px,transparent_2px),radial-gradient(circle_at_30px_95px,rgba(90,58,28,0.16)_1px,transparent_2px)] bg-[size:110px_110px] shadow-[inset_0_0_80px_rgba(0,0,0,0.35)]" />
      </main>
    </div>
  )
}

export default App

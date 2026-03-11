interface StartScreenProps {
  onStart: () => void;
}

export function StartScreen({ onStart }: StartScreenProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-50">
      <div className="text-center space-y-8 px-8">
        <div>
          <h1 className="text-6xl font-black text-white tracking-tight mb-2">
            ARENA <span className="text-red-500">BATTLE</span>
          </h1>
          <p className="text-gray-400 text-lg">3D Combat Prototype</p>
        </div>

        <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 text-left space-y-3 max-w-sm mx-auto">
          <h3 className="text-white font-semibold text-sm uppercase tracking-widest mb-4">Controls</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="text-gray-400">Move</span>
            <span className="text-white font-mono">W A S D</span>
            <span className="text-gray-400">Look</span>
            <span className="text-white font-mono">Mouse</span>
            <span className="text-gray-400">Shoot</span>
            <span className="text-white font-mono">Left Click</span>
            <span className="text-gray-400">Pause</span>
            <span className="text-white font-mono">Escape</span>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-sm text-gray-300 max-w-sm mx-auto">
          <p className="font-semibold text-white mb-2">Power-Ups</p>
          <div className="space-y-1">
            <p><span className="text-yellow-400">⚡ Speed</span> — Move faster</p>
            <p><span className="text-red-400">🔥 Rapid Fire</span> — Shoot faster</p>
            <p><span className="text-green-400">❤️ Shield</span> — Temporary invincibility</p>
          </div>
        </div>

        <button
          onClick={onStart}
          className="bg-red-600 hover:bg-red-500 text-white font-bold text-xl px-12 py-4 rounded-xl transition-all duration-150 active:scale-95 cursor-pointer shadow-lg shadow-red-900"
        >
          START GAME
        </button>
      </div>
    </div>
  );
}

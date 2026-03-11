interface GameOverScreenProps {
  score: number;
  onRestart: () => void;
}

export function GameOverScreen({ score, onRestart }: GameOverScreenProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-90 z-50">
      <div className="text-center space-y-8">
        <div>
          <h1 className="text-6xl font-black text-red-500 tracking-tight mb-2">GAME OVER</h1>
          <p className="text-gray-400 text-lg">You were overwhelmed by the horde</p>
        </div>

        <div className="bg-gray-900 border border-gray-700 rounded-xl p-8">
          <p className="text-gray-400 text-sm uppercase tracking-widest mb-2">Final Score</p>
          <p className="text-5xl font-black text-white">{score.toLocaleString()}</p>
        </div>

        <button
          onClick={onRestart}
          className="bg-red-600 hover:bg-red-500 text-white font-bold text-xl px-12 py-4 rounded-xl transition-all duration-150 active:scale-95 cursor-pointer shadow-lg shadow-red-900"
        >
          PLAY AGAIN
        </button>
      </div>
    </div>
  );
}

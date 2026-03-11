import { GameStats } from "@/App";

interface HUDProps {
  stats: GameStats;
}

export function HUD({ stats }: HUDProps) {
  const healthPct = Math.max(0, (stats.health / 100) * 100);
  const healthColor =
    healthPct > 60 ? "bg-green-500" : healthPct > 30 ? "bg-yellow-500" : "bg-red-500";

  const powerUpColors: Record<string, string> = {
    speed: "text-yellow-400",
    rapidfire: "text-red-400",
    shield: "text-blue-400",
  };

  const powerUpNames: Record<string, string> = {
    speed: "⚡ Speed Boost",
    rapidfire: "🔥 Rapid Fire",
    shield: "🛡️ Shield",
  };

  return (
    <>
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 p-4 flex items-start justify-between pointer-events-none z-40">
        {/* Health */}
        <div className="bg-black bg-opacity-70 rounded-lg p-3 min-w-[180px]">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-red-400 text-xs font-bold uppercase tracking-widest">Health</span>
            <span className="text-white text-xs font-mono ml-auto">{stats.health}/100</span>
          </div>
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${healthColor}`}
              style={{ width: `${healthPct}%` }}
            />
          </div>
        </div>

        {/* Wave + Score */}
        <div className="flex gap-3">
          <div className="bg-black bg-opacity-70 rounded-lg px-4 py-3 text-center">
            <p className="text-gray-400 text-xs uppercase tracking-widest">Wave</p>
            <p className="text-white text-2xl font-black">{stats.wave}</p>
          </div>
          <div className="bg-black bg-opacity-70 rounded-lg px-4 py-3 text-center">
            <p className="text-gray-400 text-xs uppercase tracking-widest">Score</p>
            <p className="text-white text-2xl font-black">{stats.score.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Power-up indicator */}
      {stats.activePowerUp && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-black bg-opacity-80 rounded-xl px-6 py-3 pointer-events-none z-40 border border-gray-700">
          <p className={`text-sm font-bold text-center ${powerUpColors[stats.activePowerUp] ?? "text-white"}`}>
            {powerUpNames[stats.activePowerUp] ?? stats.activePowerUp}
          </p>
          <div className="h-1 bg-gray-700 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-100"
              style={{ width: `${(stats.powerUpTimeLeft / 8) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
        <div className="relative">
          <div className="w-6 h-[1px] bg-white opacity-70 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          <div className="w-[1px] h-6 bg-white opacity-70 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          <div className="w-2 h-2 rounded-full border border-white opacity-50" />
        </div>
      </div>

      {/* Shield overlay */}
      {stats.activePowerUp === "shield" && (
        <div className="absolute inset-0 pointer-events-none z-30 border-4 border-blue-400 border-opacity-40 rounded-none" />
      )}
    </>
  );
}

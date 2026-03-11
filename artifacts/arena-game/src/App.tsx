import { useState } from "react";
import { GameScene } from "@/components/GameScene";
import { HUD } from "@/components/HUD";
import { StartScreen } from "@/components/StartScreen";
import { GameOverScreen } from "@/components/GameOverScreen";

export type GameState = "start" | "playing" | "gameover";

export interface GameStats {
  health: number;
  score: number;
  wave: number;
  activePowerUp: string | null;
  powerUpTimeLeft: number;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>("start");
  const [stats, setStats] = useState<GameStats>({
    health: 100,
    score: 0,
    wave: 1,
    activePowerUp: null,
    powerUpTimeLeft: 0,
  });
  const [finalScore, setFinalScore] = useState(0);

  const handleStart = () => {
    setStats({ health: 100, score: 0, wave: 1, activePowerUp: null, powerUpTimeLeft: 0 });
    setGameState("playing");
  };

  const handleGameOver = (score: number) => {
    setFinalScore(score);
    setGameState("gameover");
  };

  return (
    <div className="w-full h-screen bg-black overflow-hidden relative select-none">
      {gameState === "start" && <StartScreen onStart={handleStart} />}
      {gameState === "gameover" && (
        <GameOverScreen score={finalScore} onRestart={handleStart} />
      )}
      {gameState === "playing" && (
        <>
          <GameScene stats={stats} setStats={setStats} onGameOver={handleGameOver} />
          <HUD stats={stats} />
        </>
      )}
    </div>
  );
}

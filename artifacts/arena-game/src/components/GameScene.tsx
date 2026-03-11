import { useRef, useEffect, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { Sky, Stars } from "@react-three/drei";
import { Arena } from "@/components/game/Arena";
import { Player } from "@/components/game/Player";
import { EnemyManager } from "@/components/game/EnemyManager";
import { PowerUpManager } from "@/components/game/PowerUpManager";
import { BulletManager } from "@/components/game/BulletManager";
import { GameStats } from "@/App";
import { GameStateProvider } from "@/hooks/useGameState";

interface GameSceneProps {
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  onGameOver: (score: number) => void;
}

export function GameScene({ stats, setStats, onGameOver }: GameSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.focus();
  }, []);

  const handleGameOver = useCallback(
    (score: number) => {
      onGameOver(score);
    },
    [onGameOver]
  );

  return (
    <div
      ref={containerRef}
      className="w-full h-full outline-none"
      tabIndex={0}
    >
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 1000, position: [0, 2, 0] }}
        gl={{ antialias: true }}
      >
        <fog attach="fog" args={["#1a1a2e", 30, 80]} />
        <ambientLight intensity={0.3} />
        <directionalLight
          position={[10, 20, 10]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />
        <pointLight position={[0, 5, 0]} intensity={0.5} color="#ff4444" />

        <Stars radius={80} depth={50} count={3000} factor={4} />

        <GameStateProvider stats={stats} setStats={setStats} onGameOver={handleGameOver}>
          <Arena />
          <Player />
          <BulletManager />
          <EnemyManager />
          <PowerUpManager />
        </GameStateProvider>
      </Canvas>
    </div>
  );
}

import { useRef, useEffect, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { Stars } from "@react-three/drei";
import { Arena } from "@/components/game/Arena";
import { Player } from "@/components/game/Player";
import { EnemyManager } from "@/components/game/EnemyManager";
import { PowerUpManager } from "@/components/game/PowerUpManager";
import { BulletManager } from "@/components/game/BulletManager";
import { ParticleSystem } from "@/components/game/ParticleSystem";
import { PostProcessing } from "@/components/game/PostProcessing";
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
    containerRef.current?.focus();
  }, []);

  const handleGameOver = useCallback(
    (score: number) => onGameOver(score),
    [onGameOver]
  );

  return (
    <div ref={containerRef} className="w-full h-full outline-none" tabIndex={0}>
      <Canvas
        shadows
        camera={{ fov: 75, near: 0.1, far: 1000, position: [0, 2, 0] }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
        }}
      >
        {/* Fog */}
        <fog attach="fog" args={["#0a0010", 25, 75]} />

        {/* Lighting */}
        <ambientLight intensity={0.15} color="#1a0a2e" />
        <directionalLight
          position={[5, 15, 8]}
          intensity={0.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={0.5}
          shadow-camera-far={80}
          shadow-camera-left={-25}
          shadow-camera-right={25}
          shadow-camera-top={25}
          shadow-camera-bottom={-25}
          color="#ffe0cc"
        />
        <pointLight position={[0, 8, 0]} intensity={0.6} color="#440088" distance={30} />

        {/* Stars */}
        <Stars radius={70} depth={50} count={4000} factor={4} fade />

        {/* Game logic provider */}
        <GameStateProvider stats={stats} setStats={setStats} onGameOver={handleGameOver}>
          <Arena />
          <Player />
          <BulletManager />
          <EnemyManager />
          <PowerUpManager />
          <ParticleSystem />
        </GameStateProvider>

        {/* Post-processing last */}
        <PostProcessing />
      </Canvas>
    </div>
  );
}

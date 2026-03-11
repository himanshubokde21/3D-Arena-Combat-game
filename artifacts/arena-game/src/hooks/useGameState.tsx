import {
  createContext,
  useContext,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import * as THREE from "three";
import { GameStats } from "@/App";

interface Bullet {
  id: string;
  position: THREE.Vector3;
  direction: THREE.Vector3;
  speed: number;
  fromPlayer: boolean;
  createdAt: number;
}

interface Enemy {
  id: string;
  position: THREE.Vector3;
  health: number;
  maxHealth: number;
  speed: number;
  type: "basic" | "fast" | "tank";
  lastAttack: number;
}

interface PowerUp {
  id: string;
  position: THREE.Vector3;
  type: "speed" | "rapidfire" | "shield";
  createdAt: number;
}

interface GameStateContextType {
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  onGameOver: (score: number) => void;

  playerPos: React.MutableRefObject<THREE.Vector3>;
  playerDir: React.MutableRefObject<THREE.Vector3>;

  bullets: React.MutableRefObject<Bullet[]>;
  enemies: React.MutableRefObject<Enemy[]>;
  powerUps: React.MutableRefObject<PowerUp[]>;

  spawnBullet: (pos: THREE.Vector3, dir: THREE.Vector3, fromPlayer: boolean) => void;
  spawnEnemy: (pos: THREE.Vector3, type: Enemy["type"]) => void;
  spawnPowerUp: (pos: THREE.Vector3, type: PowerUp["type"]) => void;

  removeBullet: (id: string) => void;
  removeEnemy: (id: string) => void;
  removePowerUp: (id: string) => void;

  damageEnemy: (id: string, dmg: number) => boolean;
}

const GameStateContext = createContext<GameStateContextType | null>(null);

let bulletIdCounter = 0;
let enemyIdCounter = 0;
let powerUpIdCounter = 0;

interface Props {
  children: ReactNode;
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  onGameOver: (score: number) => void;
}

export function GameStateProvider({ children, stats, setStats, onGameOver }: Props) {
  const playerPos = useRef(new THREE.Vector3(0, 0.5, 0));
  const playerDir = useRef(new THREE.Vector3(0, 0, -1));

  const bullets = useRef<Bullet[]>([]);
  const enemies = useRef<Enemy[]>([]);
  const powerUps = useRef<PowerUp[]>([]);

  const spawnBullet = useCallback(
    (pos: THREE.Vector3, dir: THREE.Vector3, fromPlayer: boolean) => {
      bulletIdCounter++;
      bullets.current.push({
        id: `b${bulletIdCounter}`,
        position: pos.clone(),
        direction: dir.clone().normalize(),
        speed: fromPlayer ? 30 : 10,
        fromPlayer,
        createdAt: Date.now(),
      });
    },
    []
  );

  const spawnEnemy = useCallback(
    (pos: THREE.Vector3, type: Enemy["type"]) => {
      enemyIdCounter++;
      const configs = {
        basic: { health: 30, speed: 3 },
        fast: { health: 15, speed: 6 },
        tank: { health: 80, speed: 1.5 },
      };
      const cfg = configs[type];
      enemies.current.push({
        id: `e${enemyIdCounter}`,
        position: pos.clone(),
        health: cfg.health,
        maxHealth: cfg.health,
        speed: cfg.speed,
        type,
        lastAttack: 0,
      });
    },
    []
  );

  const spawnPowerUp = useCallback(
    (pos: THREE.Vector3, type: PowerUp["type"]) => {
      powerUpIdCounter++;
      powerUps.current.push({
        id: `p${powerUpIdCounter}`,
        position: pos.clone(),
        type,
        createdAt: Date.now(),
      });
    },
    []
  );

  const removeBullet = useCallback((id: string) => {
    bullets.current = bullets.current.filter((b) => b.id !== id);
  }, []);

  const removeEnemy = useCallback((id: string) => {
    enemies.current = enemies.current.filter((e) => e.id !== id);
  }, []);

  const removePowerUp = useCallback((id: string) => {
    powerUps.current = powerUps.current.filter((p) => p.id !== id);
  }, []);

  const damageEnemy = useCallback(
    (id: string, dmg: number): boolean => {
      const enemy = enemies.current.find((e) => e.id === id);
      if (!enemy) return false;
      enemy.health -= dmg;
      if (enemy.health <= 0) {
        removeEnemy(id);
        const points = { basic: 100, fast: 150, tank: 300 }[enemy.type];
        setStats((s) => ({ ...s, score: s.score + points }));
        return true;
      }
      return false;
    },
    [removeEnemy, setStats]
  );

  return (
    <GameStateContext.Provider
      value={{
        stats,
        setStats,
        onGameOver,
        playerPos,
        playerDir,
        bullets,
        enemies,
        powerUps,
        spawnBullet,
        spawnEnemy,
        spawnPowerUp,
        removeBullet,
        removeEnemy,
        removePowerUp,
        damageEnemy,
      }}
    >
      {children}
    </GameStateContext.Provider>
  );
}

export function useGameState() {
  const ctx = useContext(GameStateContext);
  if (!ctx) throw new Error("useGameState must be used within GameStateProvider");
  return ctx;
}

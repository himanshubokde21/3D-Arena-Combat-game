import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";

const ARENA_HALF = 18;
const SHOOT_RANGE = 14;
const MELEE_RANGE = 1.2;
const ATTACK_COOLDOWN = 1500;
const ENEMY_SHOOT_COOLDOWN = 2000;

type EnemyType = "basic" | "fast" | "tank";

function randomSpawnPos(): THREE.Vector3 {
  const side = Math.floor(Math.random() * 4);
  const spread = (Math.random() - 0.5) * ARENA_HALF * 1.5;
  const edgeDist = ARENA_HALF - 1;
  switch (side) {
    case 0: return new THREE.Vector3(spread, 0.5, -edgeDist);
    case 1: return new THREE.Vector3(spread, 0.5, edgeDist);
    case 2: return new THREE.Vector3(-edgeDist, 0.5, spread);
    default: return new THREE.Vector3(edgeDist, 0.5, spread);
  }
}

const WAVE_CONFIGS: { types: EnemyType[]; count: number }[] = [
  { types: ["basic"], count: 3 },
  { types: ["basic", "fast"], count: 5 },
  { types: ["basic", "fast", "tank"], count: 7 },
  { types: ["fast", "tank"], count: 6 },
  { types: ["basic", "fast", "tank"], count: 10 },
];

export function EnemyManager() {
  const { enemies, spawnEnemy, removeEnemy, playerPos, spawnBullet, setStats, stats } = useGameState();
  const statsRef = useRef(stats);
  const waveRef = useRef(1);
  const waveInProgress = useRef(false);
  const waveStartTime = useRef(0);
  const lastEnemyShotTime = useRef<Map<string, number>>(new Map());
  const meshRefs = useRef<Map<string, THREE.Mesh>>(new Map());

  useEffect(() => {
    statsRef.current = stats;
    waveRef.current = stats.wave;
  }, [stats]);

  // Spawn wave
  const spawnWave = (wave: number) => {
    const cfg = WAVE_CONFIGS[Math.min(wave - 1, WAVE_CONFIGS.length - 1)];
    const extra = Math.max(0, wave - WAVE_CONFIGS.length);
    const count = cfg.count + extra * 2;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const pos = randomSpawnPos();
        const type = cfg.types[Math.floor(Math.random() * cfg.types.length)];
        spawnEnemy(pos, type);
      }, i * 400);
    }
  };

  useEffect(() => {
    // Start first wave
    setTimeout(() => {
      waveInProgress.current = true;
      waveStartTime.current = Date.now();
      spawnWave(1);
    }, 1500);
  }, []);

  useFrame((_, delta) => {
    const now = Date.now();

    // Check if wave is cleared
    if (
      waveInProgress.current &&
      enemies.current.length === 0 &&
      now - waveStartTime.current > 3000
    ) {
      waveInProgress.current = false;
      const nextWave = waveRef.current + 1;
      setStats((s) => ({ ...s, wave: nextWave }));

      setTimeout(() => {
        waveInProgress.current = true;
        waveStartTime.current = Date.now();
        spawnWave(nextWave);
      }, 3000);
    }

    for (const enemy of enemies.current) {
      const toPlayer = new THREE.Vector3()
        .subVectors(playerPos.current, enemy.position);
      const dist = toPlayer.length();

      // Move towards player (except if in melee range)
      if (dist > MELEE_RANGE) {
        const moveSpeed = enemy.speed;
        const moveDir = toPlayer.clone().normalize().multiplyScalar(moveSpeed * delta);
        enemy.position.add(moveDir);
        enemy.position.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, enemy.position.x));
        enemy.position.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, enemy.position.z));
      }

      // Update mesh
      const mesh = meshRefs.current.get(enemy.id);
      if (mesh) {
        mesh.position.copy(enemy.position);
        // Face player
        mesh.lookAt(playerPos.current.x, enemy.position.y, playerPos.current.z);
      }

      // Melee attack
      if (dist < MELEE_RANGE && now - enemy.lastAttack > ATTACK_COOLDOWN) {
        enemy.lastAttack = now;
        const dmg = enemy.type === "tank" ? 20 : 10;
        if (typeof (window as any).__takeDamage === "function") {
          (window as any).__takeDamage(dmg);
        }
      }

      // Ranged attack (only basic & tank shoot)
      if (
        (enemy.type === "basic" || enemy.type === "tank") &&
        dist < SHOOT_RANGE &&
        dist > MELEE_RANGE * 1.5
      ) {
        const lastShot = lastEnemyShotTime.current.get(enemy.id) ?? 0;
        const cooldown = enemy.type === "tank" ? ENEMY_SHOOT_COOLDOWN * 0.6 : ENEMY_SHOOT_COOLDOWN;
        if (now - lastShot > cooldown) {
          lastEnemyShotTime.current.set(enemy.id, now);
          const shootDir = toPlayer.clone().normalize();
          shootDir.y = 0;
          shootDir.normalize();
          const bulletOrigin = enemy.position
            .clone()
            .add(new THREE.Vector3(0, 0.8, 0))
            .addScaledVector(shootDir, 0.6);
          spawnBullet(bulletOrigin, shootDir, false);
        }
      }
    }
  });

  const getEnemyColor = (type: EnemyType) => {
    switch (type) {
      case "basic": return "#ef4444";
      case "fast": return "#f97316";
      case "tank": return "#7c3aed";
    }
  };

  const getEnemySize = (type: EnemyType): [number, number, number] => {
    switch (type) {
      case "basic": return [0.7, 1.2, 0.7];
      case "fast": return [0.5, 0.9, 0.5];
      case "tank": return [1.0, 1.5, 1.0];
    }
  };

  return (
    <group>
      {enemies.current.map((enemy) => {
        const color = getEnemyColor(enemy.type);
        const size = getEnemySize(enemy.type);
        const healthPct = enemy.health / enemy.maxHealth;

        return (
          <group key={enemy.id} position={enemy.position.toArray()}>
            {/* Body */}
            <mesh
              ref={(mesh) => {
                if (mesh) meshRefs.current.set(enemy.id, mesh);
                else meshRefs.current.delete(enemy.id);
              }}
              castShadow
            >
              <boxGeometry args={size} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.4}
                roughness={0.5}
                metalness={0.3}
              />
            </mesh>

            {/* Health bar */}
            <group position={[0, size[1] / 2 + 0.4, 0]}>
              <mesh position={[0, 0, 0]}>
                <planeGeometry args={[1, 0.12]} />
                <meshBasicMaterial color="#1a1a1a" />
              </mesh>
              <mesh position={[(healthPct - 1) * 0.5, 0, 0.001]}>
                <planeGeometry args={[healthPct, 0.1]} />
                <meshBasicMaterial color={healthPct > 0.5 ? "#22c55e" : "#ef4444"} />
              </mesh>
            </group>

            {/* Eye glow */}
            <mesh position={[0, size[1] * 0.2, -size[2] / 2 - 0.01]}>
              <planeGeometry args={[0.3, 0.08]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

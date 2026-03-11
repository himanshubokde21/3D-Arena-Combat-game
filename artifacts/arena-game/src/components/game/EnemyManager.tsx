import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";
import { spawnParticleBurst } from "./ParticleSystem";
import { enemyVertexShader, enemyFragmentShader } from "./shaders/EnemyShader";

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

const ENEMY_COLORS: Record<EnemyType, THREE.Color> = {
  basic: new THREE.Color("#ef4444"),
  fast: new THREE.Color("#f97316"),
  tank: new THREE.Color("#7c3aed"),
};

const DEATH_COLORS: Record<EnemyType, string> = {
  basic: "#ff2222",
  fast: "#ff8800",
  tank: "#aa44ff",
};

export function EnemyManager() {
  const { enemies, spawnEnemy, playerPos, spawnBullet, setStats, damageEnemy } = useGameState();
  const statsRef = useRef({ wave: 1 });
  const waveRef = useRef(1);
  const waveInProgress = useRef(false);
  const waveStartTime = useRef(0);
  const lastEnemyShotTime = useRef<Map<string, number>>(new Map());
  const groupRefs = useRef<Map<string, THREE.Group>>(new Map());
  const shaderRefs = useRef<Map<string, THREE.ShaderMaterial>>(new Map());
  const deadSet = useRef<Set<string>>(new Set());

  // Track previous enemy count to detect kills
  const prevEnemyIds = useRef<Set<string>>(new Set());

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
    setTimeout(() => {
      waveInProgress.current = true;
      waveStartTime.current = Date.now();
      spawnWave(1);
    }, 1500);
  }, []);

  useFrame((state, delta) => {
    const now = Date.now();
    const t = state.clock.getElapsedTime();

    // Wave management
    if (
      waveInProgress.current &&
      enemies.current.length === 0 &&
      now - waveStartTime.current > 3000
    ) {
      waveInProgress.current = false;
      const nextWave = waveRef.current + 1;
      waveRef.current = nextWave;
      setStats((s) => ({ ...s, wave: nextWave }));

      setTimeout(() => {
        waveInProgress.current = true;
        waveStartTime.current = Date.now();
        spawnWave(nextWave);
      }, 3000);
    }

    // Detect removed enemies (killed) → spawn death explosion
    const currentIds = new Set(enemies.current.map((e) => e.id));
    for (const id of prevEnemyIds.current) {
      if (!currentIds.has(id) && !deadSet.current.has(id)) {
        deadSet.current.add(id);
        const group = groupRefs.current.get(id);
        if (group) {
          spawnParticleBurst(group.position, "#ff3333", 20, 7);
          spawnParticleBurst(group.position.clone().add(new THREE.Vector3(0, 0.5, 0)), "#ffaa00", 12, 5);
        }
        groupRefs.current.delete(id);
        shaderRefs.current.delete(id);
      }
    }
    prevEnemyIds.current = currentIds;

    for (const enemy of enemies.current) {
      const toPlayer = new THREE.Vector3().subVectors(playerPos.current, enemy.position);
      const dist = toPlayer.length();

      // Movement
      if (dist > MELEE_RANGE) {
        const moveSpeed = enemy.speed;
        enemy.position.addScaledVector(toPlayer.clone().normalize(), moveSpeed * delta);
        enemy.position.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, enemy.position.x));
        enemy.position.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, enemy.position.z));
      }

      // Idle bob animation
      const bobY = Math.sin(t * 2.5 + parseFloat(enemy.id.slice(1)) * 0.7) * 0.08;

      const group = groupRefs.current.get(enemy.id);
      if (group) {
        group.position.copy(enemy.position);
        group.position.y += bobY;
        group.lookAt(playerPos.current.x, group.position.y, playerPos.current.z);
      }

      // Update shader uniforms
      const mat = shaderRefs.current.get(enemy.id);
      if (mat) {
        mat.uniforms.uTime.value = t;
        mat.uniforms.uHealth.value = enemy.health / enemy.maxHealth;
      }

      // Melee attack
      if (dist < MELEE_RANGE && now - enemy.lastAttack > ATTACK_COOLDOWN) {
        enemy.lastAttack = now;
        const dmg = enemy.type === "tank" ? 20 : 10;
        if (typeof (window as any).__takeDamage === "function") {
          (window as any).__takeDamage(dmg);
        }
      }

      // Ranged attack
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

  const getSize = (type: EnemyType): [number, number, number] => {
    switch (type) {
      case "basic": return [0.7, 1.2, 0.7];
      case "fast": return [0.5, 0.9, 0.5];
      case "tank": return [1.0, 1.5, 1.0];
    }
  };

  const getLightColor = (type: EnemyType): string => {
    switch (type) {
      case "basic": return "#ff2222";
      case "fast": return "#ff8822";
      case "tank": return "#9944ff";
    }
  };

  return (
    <group>
      {enemies.current.map((enemy) => {
        const size = getSize(enemy.type);
        const color = ENEMY_COLORS[enemy.type];
        const healthPct = enemy.health / enemy.maxHealth;

        return (
          <group
            key={enemy.id}
            ref={(g) => {
              if (g) groupRefs.current.set(enemy.id, g);
            }}
            position={enemy.position.toArray()}
          >
            {/* Body with shader */}
            <mesh castShadow>
              <boxGeometry args={size} />
              <shaderMaterial
                ref={(mat) => {
                  if (mat) shaderRefs.current.set(enemy.id, mat as THREE.ShaderMaterial);
                }}
                vertexShader={enemyVertexShader}
                fragmentShader={enemyFragmentShader}
                uniforms={{
                  uTime: { value: 0 },
                  uColor: { value: color },
                  uHealth: { value: healthPct },
                }}
              />
            </mesh>

            {/* Point light emanating from enemy */}
            <pointLight
              color={getLightColor(enemy.type)}
              intensity={1.5}
              distance={4}
              decay={2}
            />

            {/* Health bar */}
            <group position={[0, size[1] / 2 + 0.45, 0]} rotation={[0, 0, 0]}>
              <mesh>
                <planeGeometry args={[1, 0.12]} />
                <meshBasicMaterial color="#111111" />
              </mesh>
              <mesh position={[(healthPct - 1) * 0.5, 0, 0.002]}>
                <planeGeometry args={[healthPct, 0.1]} />
                <meshBasicMaterial color={healthPct > 0.5 ? "#22c55e" : "#ef4444"} />
              </mesh>
            </group>

            {/* Eye glow */}
            <mesh position={[0, size[1] * 0.18, -size[2] / 2 - 0.01]}>
              <planeGeometry args={[0.28, 0.07]} />
              <meshBasicMaterial color="white" />
            </mesh>
            <pointLight
              position={[0, size[1] * 0.18, -size[2] / 2]}
              color="white"
              intensity={0.5}
              distance={1.5}
            />

            {/* Tank extra: shoulder plates */}
            {enemy.type === "tank" && (
              <>
                <mesh position={[-0.65, 0.3, 0]} castShadow>
                  <boxGeometry args={[0.3, 0.5, 0.6]} />
                  <meshStandardMaterial color="#4c1d95" emissive="#7c3aed" emissiveIntensity={0.4} metalness={0.9} roughness={0.2} />
                </mesh>
                <mesh position={[0.65, 0.3, 0]} castShadow>
                  <boxGeometry args={[0.3, 0.5, 0.6]} />
                  <meshStandardMaterial color="#4c1d95" emissive="#7c3aed" emissiveIntensity={0.4} metalness={0.9} roughness={0.2} />
                </mesh>
              </>
            )}

            {/* Fast enemy extra: fin */}
            {enemy.type === "fast" && (
              <mesh position={[0, size[1] * 0.5, 0]} castShadow>
                <coneGeometry args={[0.1, 0.4, 4]} />
                <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={1} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

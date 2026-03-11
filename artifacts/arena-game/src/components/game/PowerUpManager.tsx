import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";
import { spawnParticleBurst } from "./ParticleSystem";

const PICKUP_RADIUS = 1.2;
const POWERUP_LIFETIME = 14000;
const SPAWN_INTERVAL = 10000;
const POWERUP_DURATION = 8000;

const TYPES = ["speed", "rapidfire", "shield"] as const;

const POWERUP_COLORS: Record<string, string> = {
  speed: "#facc15",
  rapidfire: "#ef4444",
  shield: "#3b82f6",
};

const POWERUP_EMISSIVE_INTENSITY = 3;

export function PowerUpManager() {
  const { powerUps, spawnPowerUp, removePowerUp, playerPos, setStats } = useGameState();
  const meshRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const ringRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const lastSpawn = useRef(0);

  useEffect(() => {
    // Initial spawn
    setTimeout(() => {
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        0.6,
        (Math.random() - 0.5) * 24
      );
      spawnPowerUp(pos, TYPES[Math.floor(Math.random() * TYPES.length)]);
    }, 5000);
  }, [spawnPowerUp]);

  useFrame((state, delta) => {
    const now = Date.now();

    // Periodic spawn
    if (now - lastSpawn.current > SPAWN_INTERVAL) {
      lastSpawn.current = now;
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        0.6,
        (Math.random() - 0.5) * 24
      );
      spawnPowerUp(pos, TYPES[Math.floor(Math.random() * TYPES.length)]);
    }

    const toRemove: string[] = [];

    for (const pu of powerUps.current) {
      if (now - pu.createdAt > POWERUP_LIFETIME) {
        toRemove.push(pu.id);
        continue;
      }

      const t = state.clock.getElapsedTime();
      const seed = pu.position.x + pu.position.z;

      // Animated float + spin
      const mesh = meshRefs.current.get(pu.id);
      if (mesh) {
        mesh.position.y = 0.6 + Math.sin(t * 2.2 + seed) * 0.18;
        mesh.rotation.y += delta * 2.5;
        mesh.rotation.x += delta * 1.2;

        // Pulse scale
        const scale = 1 + Math.sin(t * 4 + seed) * 0.1;
        mesh.scale.setScalar(scale);
      }

      // Rotating ring
      const ring = ringRefs.current.get(pu.id);
      if (ring) {
        ring.rotation.z = t * 2;
        ring.scale.setScalar(1 + Math.sin(t * 3 + seed) * 0.08);
      }

      // Pickup check
      const dist = playerPos.current.distanceTo(pu.position);
      if (dist < PICKUP_RADIUS) {
        toRemove.push(pu.id);
        spawnParticleBurst(pu.position, POWERUP_COLORS[pu.type] ?? "#fff", 16, 6);

        const puType = pu.type;
        setStats((s) => ({ ...s, activePowerUp: puType, powerUpTimeLeft: POWERUP_DURATION / 1000 }));

        const tickInterval = setInterval(() => {
          setStats((s) => {
            const newTime = s.powerUpTimeLeft - 0.1;
            if (newTime <= 0) {
              clearInterval(tickInterval);
              return { ...s, activePowerUp: null, powerUpTimeLeft: 0 };
            }
            return { ...s, powerUpTimeLeft: newTime };
          });
        }, 100);

        setTimeout(() => {
          clearInterval(tickInterval);
          setStats((s) => ({ ...s, activePowerUp: null, powerUpTimeLeft: 0 }));
        }, POWERUP_DURATION);
      }
    }

    for (const id of toRemove) {
      removePowerUp(id);
      meshRefs.current.delete(id);
      ringRefs.current.delete(id);
    }
  });

  return (
    <group>
      {powerUps.current.map((pu) => {
        const color = POWERUP_COLORS[pu.type] ?? "#ffffff";

        return (
          <group key={pu.id} position={pu.position.toArray()}>
            {/* Spinning floor ring */}
            <mesh
              ref={(m) => { if (m) ringRefs.current.set(pu.id, m); else ringRefs.current.delete(pu.id); }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, -0.58, 0]}
            >
              <ringGeometry args={[0.5, 0.75, 32]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={2}
                transparent
                opacity={0.7}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* Ground glow disc */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.59, 0]}>
              <circleGeometry args={[1.0, 32]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1}
                transparent
                opacity={0.15}
              />
            </mesh>

            {/* Main orb */}
            <mesh
              ref={(m) => { if (m) meshRefs.current.set(pu.id, m); else meshRefs.current.delete(pu.id); }}
              position={[0, 0, 0]}
            >
              <icosahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={POWERUP_EMISSIVE_INTENSITY}
                roughness={0.05}
                metalness={0.9}
              />
            </mesh>

            {/* Inner glow orb */}
            <mesh position={[0, 0, 0]}>
              <sphereGeometry args={[0.22, 16, 16]} />
              <meshStandardMaterial
                color="white"
                emissive="white"
                emissiveIntensity={2}
                transparent
                opacity={0.6}
              />
            </mesh>

            {/* Point light */}
            <pointLight color={color} intensity={4} distance={6} decay={2} />
          </group>
        );
      })}
    </group>
  );
}

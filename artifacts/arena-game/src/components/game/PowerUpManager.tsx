import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";

const PICKUP_RADIUS = 1.2;
const POWERUP_LIFETIME = 12000;
const SPAWN_INTERVAL = 10000;
const POWERUP_DURATION = 8000;

const TYPES = ["speed", "rapidfire", "shield"] as const;

export function PowerUpManager() {
  const { powerUps, spawnPowerUp, removePowerUp, playerPos, setStats } = useGameState();
  const meshRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const lastSpawn = useRef(0);

  useEffect(() => {
    // Initial spawn
    setTimeout(() => {
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        0.6,
        (Math.random() - 0.5) * 24
      );
      const type = TYPES[Math.floor(Math.random() * TYPES.length)];
      spawnPowerUp(pos, type);
    }, 5000);
  }, [spawnPowerUp]);

  useFrame((state, delta) => {
    const now = Date.now();

    // Auto-spawn power-ups
    if (now - lastSpawn.current > SPAWN_INTERVAL) {
      lastSpawn.current = now;
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 24,
        0.6,
        (Math.random() - 0.5) * 24
      );
      const type = TYPES[Math.floor(Math.random() * TYPES.length)];
      spawnPowerUp(pos, type);
    }

    const toRemove: string[] = [];

    for (const pu of powerUps.current) {
      // Expire old power-ups
      if (now - pu.createdAt > POWERUP_LIFETIME) {
        toRemove.push(pu.id);
        continue;
      }

      // Animate
      const mesh = meshRefs.current.get(pu.id);
      if (mesh) {
        mesh.position.y = 0.6 + Math.sin(state.clock.elapsedTime * 2 + pu.position.x) * 0.15;
        mesh.rotation.y += delta * 2;
      }

      // Check pickup
      const dist = playerPos.current.distanceTo(pu.position);
      if (dist < PICKUP_RADIUS) {
        toRemove.push(pu.id);
        // Apply power-up
        const puType = pu.type;
        setStats((s) => ({ ...s, activePowerUp: puType, powerUpTimeLeft: POWERUP_DURATION / 1000 }));

        // Start countdown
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

        // Clear power-up after duration
        setTimeout(() => {
          clearInterval(tickInterval);
          setStats((s) => ({ ...s, activePowerUp: null, powerUpTimeLeft: 0 }));
        }, POWERUP_DURATION);
      }
    }

    for (const id of toRemove) {
      removePowerUp(id);
      meshRefs.current.delete(id);
    }
  });

  const getColor = (type: string) => {
    switch (type) {
      case "speed": return "#facc15";
      case "rapidfire": return "#ef4444";
      case "shield": return "#3b82f6";
      default: return "#ffffff";
    }
  };

  const getLabel = (type: string) => {
    switch (type) {
      case "speed": return "S";
      case "rapidfire": return "R";
      case "shield": return "🛡";
      default: return "?";
    }
  };

  return (
    <group>
      {powerUps.current.map((pu) => {
        const color = getColor(pu.type);

        return (
          <group key={pu.id} position={pu.position.toArray()}>
            {/* Glow ring on floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.55, 0]}>
              <ringGeometry args={[0.5, 0.7, 24]} />
              <meshBasicMaterial color={color} transparent opacity={0.5} />
            </mesh>

            {/* Main orb */}
            <mesh
              ref={(mesh) => {
                if (mesh) meshRefs.current.set(pu.id, mesh);
                else meshRefs.current.delete(pu.id);
              }}
            >
              <octahedronGeometry args={[0.4, 0]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1.5}
                roughness={0.2}
                metalness={0.8}
              />
            </mesh>

            {/* Point light glow */}
            <pointLight color={color} intensity={2} distance={4} />
          </group>
        );
      })}
    </group>
  );
}

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";
import { spawnParticleBurst } from "./ParticleSystem";

const BULLET_LIFETIME = 3000;
const BULLET_RADIUS = 0.12;

// Trail geometry per bullet
const TRAIL_LENGTH = 8;

export function BulletManager() {
  const { bullets, removeBullet, enemies, damageEnemy, playerPos } = useGameState();
  const meshRefs = useRef<Map<string, THREE.Mesh>>(new Map());
  const lightRefs = useRef<Map<string, THREE.PointLight>>(new Map());
  const trailPositions = useRef<Map<string, THREE.Vector3[]>>(new Map());

  useFrame((_, delta) => {
    const now = Date.now();
    const toRemove: string[] = [];

    for (const bullet of bullets.current) {
      if (now - bullet.createdAt > BULLET_LIFETIME) {
        toRemove.push(bullet.id);
        continue;
      }

      // Move bullet
      bullet.position.addScaledVector(bullet.direction, bullet.speed * delta);

      // Update mesh + light
      const mesh = meshRefs.current.get(bullet.id);
      const light = lightRefs.current.get(bullet.id);
      if (mesh) mesh.position.copy(bullet.position);
      if (light) light.position.copy(bullet.position);

      // Trail update
      let trail = trailPositions.current.get(bullet.id);
      if (!trail) {
        trail = Array(TRAIL_LENGTH).fill(null).map(() => bullet.position.clone());
        trailPositions.current.set(bullet.id, trail);
      }
      trail.unshift(bullet.position.clone());
      if (trail.length > TRAIL_LENGTH) trail.pop();

      // Arena bounds
      if (
        Math.abs(bullet.position.x) > 20 ||
        Math.abs(bullet.position.z) > 20 ||
        bullet.position.y < 0 ||
        bullet.position.y > 10
      ) {
        spawnParticleBurst(bullet.position, bullet.fromPlayer ? "#facc15" : "#ef4444", 6, 3);
        toRemove.push(bullet.id);
        continue;
      }

      if (bullet.fromPlayer) {
        for (const enemy of enemies.current) {
          const dist = bullet.position.distanceTo(enemy.position);
          const hitRadius = enemy.type === "tank" ? 1.0 : 0.7;
          if (dist < hitRadius + BULLET_RADIUS) {
            spawnParticleBurst(bullet.position, "#ff6b35", 10, 5);
            damageEnemy(enemy.id, 20);
            toRemove.push(bullet.id);
            break;
          }
        }
      } else {
        const playerCenter = playerPos.current.clone().add(new THREE.Vector3(0, 0.9, 0));
        const dist = bullet.position.distanceTo(playerCenter);
        if (dist < 0.5 + BULLET_RADIUS) {
          spawnParticleBurst(bullet.position, "#ef4444", 8, 4);
          if (typeof (window as any).__takeDamage === "function") {
            (window as any).__takeDamage(10);
          }
          toRemove.push(bullet.id);
        }
      }
    }

    for (const id of toRemove) {
      removeBullet(id);
      meshRefs.current.delete(id);
      lightRefs.current.delete(id);
      trailPositions.current.delete(id);
    }
  });

  return (
    <group>
      {bullets.current.map((bullet) => {
        const color = bullet.fromPlayer ? "#facc15" : "#ef4444";
        return (
          <group key={bullet.id}>
            {/* Main bullet sphere */}
            <mesh
              ref={(mesh) => {
                if (mesh) meshRefs.current.set(bullet.id, mesh);
                else meshRefs.current.delete(bullet.id);
              }}
              position={bullet.position.toArray()}
            >
              <sphereGeometry args={[BULLET_RADIUS, 8, 8]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={4}
                roughness={0}
                metalness={0}
              />
            </mesh>
            {/* Dynamic glow light */}
            <pointLight
              ref={(l) => {
                if (l) lightRefs.current.set(bullet.id, l);
                else lightRefs.current.delete(bullet.id);
              }}
              position={bullet.position.toArray()}
              color={color}
              intensity={bullet.fromPlayer ? 3 : 2}
              distance={2.5}
              decay={2}
            />
          </group>
        );
      })}
    </group>
  );
}

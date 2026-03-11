import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";

const BULLET_LIFETIME = 3000;
const BULLET_RADIUS = 0.12;

export function BulletManager() {
  const { bullets, removeBullet, enemies, damageEnemy, playerPos, setStats } = useGameState();
  const meshRefs = useRef<Map<string, THREE.Mesh>>(new Map());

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

      // Update mesh position
      const mesh = meshRefs.current.get(bullet.id);
      if (mesh) {
        mesh.position.copy(bullet.position);
      }

      // Arena bounds check
      if (
        Math.abs(bullet.position.x) > 20 ||
        Math.abs(bullet.position.z) > 20 ||
        bullet.position.y < 0 ||
        bullet.position.y > 10
      ) {
        toRemove.push(bullet.id);
        continue;
      }

      if (bullet.fromPlayer) {
        // Check vs enemies
        for (const enemy of enemies.current) {
          const dist = bullet.position.distanceTo(enemy.position);
          const hitRadius = enemy.type === "tank" ? 1.0 : 0.7;
          if (dist < hitRadius + BULLET_RADIUS) {
            damageEnemy(enemy.id, 20);
            toRemove.push(bullet.id);
            break;
          }
        }
      } else {
        // Enemy bullet hits player
        const playerCenter = playerPos.current.clone().add(new THREE.Vector3(0, 0.9, 0));
        const dist = bullet.position.distanceTo(playerCenter);
        if (dist < 0.5 + BULLET_RADIUS) {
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
    }
  });

  return (
    <group>
      {bullets.current.map((bullet) => (
        <mesh
          key={bullet.id}
          position={bullet.position.toArray()}
          ref={(mesh) => {
            if (mesh) meshRefs.current.set(bullet.id, mesh);
            else meshRefs.current.delete(bullet.id);
          }}
        >
          <sphereGeometry args={[BULLET_RADIUS, 6, 6]} />
          <meshStandardMaterial
            color={bullet.fromPlayer ? "#facc15" : "#ef4444"}
            emissive={bullet.fromPlayer ? "#facc15" : "#ef4444"}
            emissiveIntensity={3}
          />
        </mesh>
      ))}
    </group>
  );
}

import { useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Particle {
  id: string;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  color: string;
  scale: number;
}

const particles: Particle[] = [];
let pId = 0;

export function spawnParticleBurst(
  pos: THREE.Vector3,
  color: string,
  count = 12,
  speed = 6
) {
  for (let i = 0; i < count; i++) {
    const vel = new THREE.Vector3(
      (Math.random() - 0.5) * speed,
      Math.random() * speed * 0.8 + 1,
      (Math.random() - 0.5) * speed
    );
    pId++;
    particles.push({
      id: `p${pId}`,
      position: pos.clone(),
      velocity: vel,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2,
      color,
      scale: 0.08 + Math.random() * 0.12,
    });
  }
}

export function spawnMuzzleFlash(pos: THREE.Vector3, dir: THREE.Vector3) {
  for (let i = 0; i < 6; i++) {
    const vel = dir.clone().multiplyScalar(8 + Math.random() * 6);
    vel.x += (Math.random() - 0.5) * 4;
    vel.y += (Math.random() - 0.5) * 4;
    vel.z += (Math.random() - 0.5) * 4;
    pId++;
    particles.push({
      id: `p${pId}`,
      position: pos.clone(),
      velocity: vel,
      life: 0.15 + Math.random() * 0.1,
      maxLife: 0.25,
      color: "#facc15",
      scale: 0.06 + Math.random() * 0.08,
    });
  }
}

export function ParticleSystem() {
  const dummyRef = useRef(new THREE.Object3D());
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const MAX = 500;

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= delta;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.position.addScaledVector(p.velocity, delta);
      p.velocity.y -= 9.8 * delta; // gravity
    }

    // Update instanced mesh
    const count = Math.min(particles.length, MAX);
    mesh.count = count;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const t = p.life / p.maxLife;
      const scale = p.scale * t;

      dummyRef.current.position.copy(p.position);
      dummyRef.current.scale.setScalar(scale);
      dummyRef.current.updateMatrix();
      mesh.setMatrixAt(i, dummyRef.current.matrix);

      // Fade color
      const c = new THREE.Color(p.color);
      c.multiplyScalar(t);
      mesh.setColorAt(i, c);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, MAX]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        emissive={"white"}
        emissiveIntensity={2}
        roughness={0.3}
        metalness={0.6}
        vertexColors
      />
    </instancedMesh>
  );
}

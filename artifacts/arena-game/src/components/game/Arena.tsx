import { useRef } from "react";
import * as THREE from "three";

const ARENA_SIZE = 40;

export function Arena() {
  const floorRef = useRef<THREE.Mesh>(null);

  return (
    <group>
      {/* Floor */}
      <mesh
        ref={floorRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[ARENA_SIZE, ARENA_SIZE, 20, 20]} />
        <meshStandardMaterial
          color="#1a1a2e"
          roughness={0.8}
          metalness={0.1}
          wireframe={false}
        />
      </mesh>

      {/* Grid lines on floor */}
      <gridHelper args={[ARENA_SIZE, 20, "#334155", "#1e293b"]} position={[0, 0.01, 0]} />

      {/* Walls */}
      {[
        { pos: [0, 2, -ARENA_SIZE / 2] as [number, number, number], rot: [0, 0, 0] as [number, number, number] },
        { pos: [0, 2, ARENA_SIZE / 2] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number] },
        { pos: [-ARENA_SIZE / 2, 2, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number] },
        { pos: [ARENA_SIZE / 2, 2, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number] },
      ].map(({ pos, rot }, i) => (
        <mesh key={i} position={pos} rotation={rot} receiveShadow castShadow>
          <planeGeometry args={[ARENA_SIZE, 4]} />
          <meshStandardMaterial color="#0f0f23" roughness={1} metalness={0} />
        </mesh>
      ))}

      {/* Corner pillars */}
      {[
        [-ARENA_SIZE / 2 + 0.5, -ARENA_SIZE / 2 + 0.5],
        [ARENA_SIZE / 2 - 0.5, -ARENA_SIZE / 2 + 0.5],
        [-ARENA_SIZE / 2 + 0.5, ARENA_SIZE / 2 - 0.5],
        [ARENA_SIZE / 2 - 0.5, ARENA_SIZE / 2 - 0.5],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 2, z]} castShadow>
          <boxGeometry args={[1, 4, 1]} />
          <meshStandardMaterial color="#e11d48" roughness={0.5} metalness={0.8} emissive="#e11d48" emissiveIntensity={0.3} />
        </mesh>
      ))}

      {/* Scattered obstacles */}
      {[
        [6, 0, 6],
        [-6, 0, 6],
        [6, 0, -6],
        [-6, 0, -6],
        [12, 0, 0],
        [-12, 0, 0],
        [0, 0, 12],
        [0, 0, -12],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y + 0.75, z]} castShadow>
          <boxGeometry args={[1.5, 1.5, 1.5]} />
          <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.4} />
        </mesh>
      ))}

      {/* Ambient glow strips along floor edges */}
      {[
        [0, 0.05, -ARENA_SIZE / 2 + 0.1],
        [0, 0.05, ARENA_SIZE / 2 - 0.1],
        [-ARENA_SIZE / 2 + 0.1, 0.05, 0],
        [ARENA_SIZE / 2 - 0.1, 0.05, 0],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} rotation={i < 2 ? [0, 0, 0] : [0, Math.PI / 2, 0]}>
          <planeGeometry args={[ARENA_SIZE, 0.2]} />
          <meshStandardMaterial color="#e11d48" emissive="#e11d48" emissiveIntensity={2} />
        </mesh>
      ))}
    </group>
  );
}

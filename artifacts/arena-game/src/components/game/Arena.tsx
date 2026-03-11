import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { floorVertexShader, floorFragmentShader } from "./shaders/FloorShader";
import { wallVertexShader, wallFragmentShader } from "./shaders/WallShader";
import { useGameState } from "@/hooks/useGameState";

const ARENA_SIZE = 40;
const HALF = ARENA_SIZE / 2;

export function Arena() {
  const { playerPos } = useGameState();
  const floorUniforms = useRef({
    uTime: { value: 0 },
    uPlayerPos: { value: new THREE.Vector3() },
  });
  const wallUniforms = useRef([
    { uTime: { value: 0 } },
    { uTime: { value: 0 } },
    { uTime: { value: 0 } },
    { uTime: { value: 0 } },
  ]);
  const pillarLightRefs = useRef<THREE.PointLight[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    floorUniforms.current.uTime.value = t;
    floorUniforms.current.uPlayerPos.value.copy(playerPos.current);
    wallUniforms.current.forEach((u) => (u.uTime.value = t));

    // Animate pillar lights
    pillarLightRefs.current.forEach((light, i) => {
      if (light) {
        const pulse = Math.sin(t * 3 + i * Math.PI * 0.5) * 0.5 + 0.5;
        light.intensity = 2 + pulse * 4;
      }
    });
  });

  return (
    <group>
      {/* Shader floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[ARENA_SIZE, ARENA_SIZE, 1, 1]} />
        <shaderMaterial
          vertexShader={floorVertexShader}
          fragmentShader={floorFragmentShader}
          uniforms={floorUniforms.current}
        />
      </mesh>

      {/* Shader walls */}
      {([
        { pos: [0, 2, -HALF] as [number,number,number], rot: [0, 0, 0] as [number,number,number] },
        { pos: [0, 2, HALF] as [number,number,number], rot: [0, Math.PI, 0] as [number,number,number] },
        { pos: [-HALF, 2, 0] as [number,number,number], rot: [0, Math.PI/2, 0] as [number,number,number] },
        { pos: [HALF, 2, 0] as [number,number,number], rot: [0, -Math.PI/2, 0] as [number,number,number] },
      ] as const).map(({ pos, rot }, i) => (
        <mesh key={i} position={pos} rotation={rot} receiveShadow>
          <planeGeometry args={[ARENA_SIZE, 4]} />
          <shaderMaterial
            vertexShader={wallVertexShader}
            fragmentShader={wallFragmentShader}
            uniforms={wallUniforms.current[i]}
          />
        </mesh>
      ))}

      {/* Corner pillars with glow */}
      {([
        [-HALF + 0.5, -HALF + 0.5],
        [HALF - 0.5, -HALF + 0.5],
        [-HALF + 0.5, HALF - 0.5],
        [HALF - 0.5, HALF - 0.5],
      ] as [number, number][]).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh castShadow>
            <boxGeometry args={[1, 4, 1]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#e11d48"
              emissiveIntensity={1.0}
              roughness={0.2}
              metalness={0.9}
            />
          </mesh>
          <pointLight
            ref={(l) => { if (l) pillarLightRefs.current[i] = l; }}
            color="#ff1a4a"
            intensity={4}
            distance={8}
            decay={2}
          />
        </group>
      ))}

      {/* Obstacles - sleek hexagonal pillars */}
      {([
        [6, 6], [-6, 6], [6, -6], [-6, -6],
        [12, 0], [-12, 0], [0, 12], [0, -12],
      ] as [number, number][]).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.7, 1.8, 6]} />
            <meshStandardMaterial
              color="#1e293b"
              emissive="#0f172a"
              roughness={0.4}
              metalness={0.8}
            />
          </mesh>
          {/* top cap glow */}
          <mesh position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.1, 6]} />
            <meshStandardMaterial
              color="#334155"
              emissive="#60a5fa"
              emissiveIntensity={0.8}
              roughness={0.1}
              metalness={1}
            />
          </mesh>
          <pointLight color="#60a5fa" intensity={1} distance={3} position={[0, 1, 0]} />
        </group>
      ))}

      {/* Floor edge neon strips */}
      {([
        { pos: [0, 0.02, -HALF + 0.05] as [number,number,number], rot: [0,0,0] as [number,number,number] },
        { pos: [0, 0.02, HALF - 0.05] as [number,number,number], rot: [0,0,0] as [number,number,number] },
        { pos: [-HALF + 0.05, 0.02, 0] as [number,number,number], rot: [0, Math.PI/2, 0] as [number,number,number] },
        { pos: [HALF - 0.05, 0.02, 0] as [number,number,number], rot: [0, Math.PI/2, 0] as [number,number,number] },
      ] as const).map(({ pos, rot }, i) => (
        <mesh key={i} position={pos} rotation={rot}>
          <planeGeometry args={[ARENA_SIZE, 0.3]} />
          <meshStandardMaterial
            color="#e11d48"
            emissive="#e11d48"
            emissiveIntensity={3}
            roughness={0}
          />
        </mesh>
      ))}

      {/* Ceiling light beams from corners */}
      {([
        [-HALF + 0.5, -HALF + 0.5],
        [HALF - 0.5, -HALF + 0.5],
        [-HALF + 0.5, HALF - 0.5],
        [HALF - 0.5, HALF - 0.5],
      ] as [number, number][]).map(([x, z], i) => (
        <mesh key={i} position={[x, 2, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.5, 4, 8, 1, true]} />
          <meshStandardMaterial
            color="#e11d48"
            emissive="#e11d48"
            emissiveIntensity={1}
            transparent
            opacity={0.15}
            side={THREE.BackSide}
          />
        </mesh>
      ))}
    </group>
  );
}

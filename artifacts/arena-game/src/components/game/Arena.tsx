import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { floorVertexShader, floorFragmentShader } from "./shaders/FloorShader";
import { wallVertexShader, wallFragmentShader } from "./shaders/WallShader";
import { useGameState } from "@/hooks/useGameState";

const ARENA_SIZE = 40;
const HALF = ARENA_SIZE / 2;

export function Arena() {
  const { playerPos } = useGameState();
  const pillarLightRefs = useRef<THREE.PointLight[]>([]);

  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: floorVertexShader,
        fragmentShader: floorFragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uPlayerPos: { value: new THREE.Vector3() },
        },
      }),
    []
  );

  const wallMats = useMemo(
    () =>
      [0, 1, 2, 3].map(
        () =>
          new THREE.ShaderMaterial({
            vertexShader: wallVertexShader,
            fragmentShader: wallFragmentShader,
            uniforms: { uTime: { value: 0 } },
          })
      ),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    floorMat.uniforms.uTime.value = t;
    floorMat.uniforms.uPlayerPos.value.copy(playerPos.current);
    wallMats.forEach((m) => (m.uniforms.uTime.value = t));

    pillarLightRefs.current.forEach((light, i) => {
      if (light) {
        const pulse = Math.sin(t * 3 + i * Math.PI * 0.5) * 0.5 + 0.5;
        light.intensity = 2 + pulse * 4;
      }
    });
  });

  const wallConfigs: { pos: [number,number,number]; rot: [number,number,number] }[] = [
    { pos: [0, 2, -HALF], rot: [0, 0, 0] },
    { pos: [0, 2,  HALF], rot: [0, Math.PI, 0] },
    { pos: [-HALF, 2, 0], rot: [0,  Math.PI / 2, 0] },
    { pos: [ HALF, 2, 0], rot: [0, -Math.PI / 2, 0] },
  ];

  const cornerPos: [number, number][] = [
    [-HALF + 0.5, -HALF + 0.5],
    [ HALF - 0.5, -HALF + 0.5],
    [-HALF + 0.5,  HALF - 0.5],
    [ HALF - 0.5,  HALF - 0.5],
  ];

  const obstaclePos: [number, number][] = [
    [6, 6], [-6, 6], [6, -6], [-6, -6],
    [12, 0], [-12, 0], [0, 12], [0, -12],
  ];

  const edgeStrips: { pos: [number,number,number]; rot: [number,number,number] }[] = [
    { pos: [0, 0.02, -HALF + 0.05], rot: [0, 0, 0] },
    { pos: [0, 0.02,  HALF - 0.05], rot: [0, 0, 0] },
    { pos: [-HALF + 0.05, 0.02, 0], rot: [0, Math.PI / 2, 0] },
    { pos: [ HALF - 0.05, 0.02, 0], rot: [0, Math.PI / 2, 0] },
  ];

  return (
    <group>
      {/* Shader floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[ARENA_SIZE, ARENA_SIZE, 1, 1]} />
      </mesh>

      {/* Shader walls */}
      {wallConfigs.map(({ pos, rot }, i) => (
        <mesh key={i} position={pos} rotation={rot} receiveShadow material={wallMats[i]}>
          <planeGeometry args={[ARENA_SIZE, 4]} />
        </mesh>
      ))}

      {/* Corner pillars with pulsing point lights */}
      {cornerPos.map(([x, z], i) => (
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
          {/* Beam cone */}
          <mesh position={[0, 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.5, 4, 8, 1, true]} />
            <meshStandardMaterial
              color="#e11d48"
              emissive="#e11d48"
              emissiveIntensity={1}
              transparent
              opacity={0.12}
              side={THREE.BackSide}
            />
          </mesh>
        </group>
      ))}

      {/* Hex obstacle pillars */}
      {obstaclePos.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.5, 0.7, 1.8, 6]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.8} />
          </mesh>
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

      {/* Neon floor-edge strips */}
      {edgeStrips.map(({ pos, rot }, i) => (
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
    </group>
  );
}

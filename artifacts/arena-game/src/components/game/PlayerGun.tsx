import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface PlayerGunProps {
  isShooting: React.MutableRefObject<boolean>;
}

export function PlayerGun({ isShooting }: PlayerGunProps) {
  const { camera } = useThree();
  const gunRef = useRef<THREE.Group>(null);
  const flashRef = useRef<THREE.PointLight>(null);
  const swayOffset = useRef(new THREE.Vector3());
  const lastPos = useRef(new THREE.Vector3());
  const bobTime = useRef(0);
  const flashTimer = useRef(0);
  const shootAnim = useRef(0);

  useFrame((_, delta) => {
    if (!gunRef.current) return;

    // Position gun relative to camera
    const camPos = camera.position.clone();
    const camDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    // Velocity-based sway
    const vel = camPos.clone().sub(lastPos.current).multiplyScalar(1 / delta);
    lastPos.current.copy(camPos);

    const targetSway = new THREE.Vector3(
      -vel.x * 0.002,
      -vel.y * 0.002,
      0
    );
    swayOffset.current.lerp(targetSway, delta * 8);

    // Walking bob
    const isMoving = vel.lengthSq() > 0.5;
    if (isMoving) bobTime.current += delta * 8;
    const bobY = Math.sin(bobTime.current) * 0.015;
    const bobX = Math.cos(bobTime.current * 0.5) * 0.008;

    // Shoot kick-back animation
    if (isShooting.current) {
      shootAnim.current = 0.08;
    }
    shootAnim.current = Math.max(0, shootAnim.current - delta * 3);

    const gunPos = camPos
      .clone()
      .addScaledVector(camDir, 0.35 - shootAnim.current)
      .addScaledVector(camRight, 0.18 + swayOffset.current.x + bobX)
      .addScaledVector(camUp, -0.14 + swayOffset.current.y + bobY);

    gunRef.current.position.copy(gunPos);
    gunRef.current.quaternion.copy(camera.quaternion);

    // Muzzle flash
    flashTimer.current -= delta;
    if (flashRef.current) {
      flashRef.current.intensity = flashTimer.current > 0 ? 8 : 0;
    }

    if (isShooting.current) {
      flashTimer.current = 0.06;
      isShooting.current = false;
    }
  });

  return (
    <group ref={gunRef}>
      {/* Gun body */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.04, 0.05, 0.22]} />
        <meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.9} />
      </mesh>
      {/* Barrel */}
      <mesh position={[0, 0.005, -0.16]}>
        <cylinderGeometry args={[0.008, 0.012, 0.2, 8]} />
        <meshStandardMaterial color="#0f172a" roughness={0.2} metalness={1.0} />
      </mesh>
      {/* Neon accent strip */}
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[0.03, 0.005, 0.2]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#facc15"
          emissiveIntensity={3}
          roughness={0}
        />
      </mesh>
      {/* Muzzle glow */}
      <mesh position={[0, 0, -0.28]}>
        <sphereGeometry args={[0.01, 6, 6]} />
        <meshStandardMaterial
          color="#facc15"
          emissive="#facc15"
          emissiveIntensity={5}
        />
      </mesh>
      <pointLight
        ref={flashRef}
        position={[0, 0, -0.28]}
        color="#facc15"
        intensity={0}
        distance={3}
        decay={2}
      />
    </group>
  );
}

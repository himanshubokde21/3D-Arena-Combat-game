import { useRef, useEffect, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";

const ARENA_HALF = 19;
const BASE_SPEED = 8;
const SHOOT_COOLDOWN_BASE = 350;
const SHOOT_COOLDOWN_RAPID = 120;

export function Player() {
  const { camera } = useThree();
  const { playerPos, playerDir, spawnBullet, setStats, stats, onGameOver } = useGameState();
  const statsRef = useRef(stats);

  const keys = useRef<Record<string, boolean>>({});
  const isPointerLocked = useRef(false);
  const lastShot = useRef(0);
  const mouseDown = useRef(false);
  const yaw = useRef(0);
  const pitch = useRef(0);
  const isDead = useRef(false);
  const isShielded = useRef(false);

  useEffect(() => {
    statsRef.current = stats;
    isShielded.current = stats.activePowerUp === "shield";
  }, [stats]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    keys.current[e.key.toLowerCase()] = true;
  }, []);
  const handleKeyUp = useCallback((e: KeyboardEvent) => {
    keys.current[e.key.toLowerCase()] = false;
  }, []);
  const handleMouseDown = useCallback((e: MouseEvent) => {
    if (e.button === 0) mouseDown.current = true;
  }, []);
  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (e.button === 0) mouseDown.current = false;
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isPointerLocked.current) return;
    yaw.current -= e.movementX * 0.002;
    pitch.current -= e.movementY * 0.002;
    pitch.current = Math.max(-Math.PI / 3, Math.min(Math.PI / 6, pitch.current));
  }, []);

  const handleClick = useCallback(() => {
    const canvas = document.querySelector("canvas");
    if (canvas && !isPointerLocked.current) {
      canvas.requestPointerLock();
    }
  }, []);

  const handlePointerLockChange = useCallback(() => {
    isPointerLocked.current = document.pointerLockElement !== null;
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("click", handleClick);
    document.addEventListener("pointerlockchange", handlePointerLockChange);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
    };
  }, [handleKeyDown, handleKeyUp, handleMouseDown, handleMouseUp, handleMouseMove, handleClick, handlePointerLockChange]);

  useFrame((_, delta) => {
    if (isDead.current) return;

    const speed = statsRef.current.activePowerUp === "speed" ? BASE_SPEED * 1.7 : BASE_SPEED;

    // Movement relative to camera yaw
    const forward = new THREE.Vector3(-Math.sin(yaw.current), 0, -Math.cos(yaw.current));
    const right = new THREE.Vector3(Math.cos(yaw.current), 0, -Math.sin(yaw.current));

    const moveDir = new THREE.Vector3();
    if (keys.current["w"] || keys.current["arrowup"]) moveDir.add(forward);
    if (keys.current["s"] || keys.current["arrowdown"]) moveDir.sub(forward);
    if (keys.current["a"] || keys.current["arrowleft"]) moveDir.sub(right);
    if (keys.current["d"] || keys.current["arrowright"]) moveDir.add(right);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize().multiplyScalar(speed * delta);
      playerPos.current.add(moveDir);
      playerPos.current.x = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, playerPos.current.x));
      playerPos.current.z = Math.max(-ARENA_HALF, Math.min(ARENA_HALF, playerPos.current.z));
    }

    // Camera follows player with look
    camera.position.set(playerPos.current.x, playerPos.current.y + 1.6, playerPos.current.z);

    const euler = new THREE.Euler(pitch.current, yaw.current, 0, "YXZ");
    camera.quaternion.setFromEuler(euler);

    // Update player look direction
    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(camera.quaternion);
    dir.y = 0;
    dir.normalize();
    playerDir.current.copy(dir);

    // Auto-shoot or mouse shoot
    const now = Date.now();
    const cooldown = statsRef.current.activePowerUp === "rapidfire" ? SHOOT_COOLDOWN_RAPID : SHOOT_COOLDOWN_BASE;
    if (mouseDown.current && now - lastShot.current > cooldown) {
      lastShot.current = now;
      const bulletDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      bulletDir.normalize();
      const bulletOrigin = playerPos.current.clone().add(new THREE.Vector3(0, 1.4, 0));
      spawnBullet(bulletOrigin, bulletDir, true);
    }
  });

  // Expose damage function via ref so EnemyManager can call it
  useEffect(() => {
    (window as any).__takeDamage = (dmg: number) => {
      if (isDead.current || isShielded.current) return;
      setStats((s) => {
        const newHealth = Math.max(0, s.health - dmg);
        if (newHealth <= 0 && !isDead.current) {
          isDead.current = true;
          setTimeout(() => onGameOver(s.score), 500);
        }
        return { ...s, health: newHealth };
      });
    };

    return () => {
      delete (window as any).__takeDamage;
    };
  }, [setStats, onGameOver]);

  return null;
}

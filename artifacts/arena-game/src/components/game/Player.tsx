import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useGameState } from "@/hooks/useGameState";
import { PlayerGun } from "./PlayerGun";
import { spawnMuzzleFlash } from "./ParticleSystem";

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
  const isShooting = useRef(false);
  const yaw = useRef(0);
  const pitch = useRef(0);
  const isDead = useRef(false);
  const isShielded = useRef(false);

  useEffect(() => {
    statsRef.current = stats;
    isShielded.current = stats.activePowerUp === "shield";
  }, [stats]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const onKeyUp = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const onMouseDown = (e: MouseEvent) => { if (e.button === 0) mouseDown.current = true; };
    const onMouseUp = (e: MouseEvent) => { if (e.button === 0) mouseDown.current = false; };
    const onMouseMove = (e: MouseEvent) => {
      if (!isPointerLocked.current) return;
      yaw.current -= e.movementX * 0.002;
      pitch.current -= e.movementY * 0.002;
      pitch.current = Math.max(-Math.PI / 3, Math.min(Math.PI / 6, pitch.current));
    };
    const onClick = () => {
      const canvas = document.querySelector("canvas");
      if (canvas && !isPointerLocked.current) canvas.requestPointerLock();
    };
    const onPLChange = () => {
      isPointerLocked.current = document.pointerLockElement !== null;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    document.addEventListener("click", onClick);
    document.addEventListener("pointerlockchange", onPLChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerlockchange", onPLChange);
    };
  }, []);

  useFrame((_, delta) => {
    if (isDead.current) return;

    const speed =
      statsRef.current.activePowerUp === "speed" ? BASE_SPEED * 1.7 : BASE_SPEED;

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

    camera.position.set(
      playerPos.current.x,
      playerPos.current.y + 1.6,
      playerPos.current.z
    );

    const euler = new THREE.Euler(pitch.current, yaw.current, 0, "YXZ");
    camera.quaternion.setFromEuler(euler);

    const dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(camera.quaternion);
    dir.y = 0;
    dir.normalize();
    playerDir.current.copy(dir);

    const now = Date.now();
    const cooldown =
      statsRef.current.activePowerUp === "rapidfire"
        ? SHOOT_COOLDOWN_RAPID
        : SHOOT_COOLDOWN_BASE;

    if (mouseDown.current && now - lastShot.current > cooldown) {
      lastShot.current = now;
      const bulletDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      bulletDir.normalize();
      const bulletOrigin = playerPos.current
        .clone()
        .add(new THREE.Vector3(0, 1.4, 0));
      spawnBullet(bulletOrigin, bulletDir, true);
      spawnMuzzleFlash(bulletOrigin.clone().addScaledVector(bulletDir, 0.5), bulletDir);
      isShooting.current = true;
    }
  });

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
    return () => { delete (window as any).__takeDamage; };
  }, [setStats, onGameOver]);

  return <PlayerGun isShooting={isShooting} />;
}

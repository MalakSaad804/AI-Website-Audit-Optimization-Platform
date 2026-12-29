import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  RoundedBox,
  MeshDistortMaterial,
  Sparkles,
} from "@react-three/drei";
import { useReducedMotion } from "motion/react";
import type { Group } from "three";

function AuditObject() {
  const groupRef = useRef<Group>(null);
  const reduceMotion = useReducedMotion();

  useFrame((_, delta) => {
    if (groupRef.current && !reduceMotion) {
      groupRef.current.rotation.y += delta * 0.35;
      groupRef.current.rotation.x += delta * 0.08;
    }
  });

  return (
    <Float
      speed={reduceMotion ? 0 : 1.8}
      rotationIntensity={reduceMotion ? 0 : 0.4}
      floatIntensity={reduceMotion ? 0 : 1.5}
    >
      <group ref={groupRef}>

        {/* Main AI cube */}

        <RoundedBox
          args={[1.8, 1.8, 1.8]}
          radius={0.18}
          smoothness={4}
        >
          <MeshDistortMaterial
            color="#4169e1"
            metalness={0.65}
            roughness={0.2}
            distort={reduceMotion ? 0 : 0.12}
            speed={2}
          />
        </RoundedBox>

        {/* Outer wireframe */}

        <mesh>
          <boxGeometry args={[2.15, 2.15, 2.15]} />
          <meshBasicMaterial
            color="#93c5fd"
            wireframe
            transparent
            opacity={0.3}
          />
        </mesh>

        {/* First orbit */}

        <mesh rotation={[Math.PI / 2.5, 0, 0]}>
          <torusGeometry args={[1.8, 0.018, 12, 80]} />
          <meshBasicMaterial color="#60a5fa" />
        </mesh>

        {/* Second orbit */}

        <mesh rotation={[0, Math.PI / 2.5, 0]}>
          <torusGeometry args={[1.95, 0.015, 12, 80]} />
          <meshBasicMaterial color="#818cf8" />
        </mesh>

        {/* Floating satellite */}

        <mesh position={[1.6, 0.9, 0.3]}>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#60a5fa"
            emissiveIntensity={2}
          />
        </mesh>

      </group>
    </Float>
  );
}

function AuditScene() {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="audit-scene h-[280px] w-full sm:h-[340px]"
      aria-hidden="true"
    >
      <Canvas
        camera={{
          position: [4, 3, 5],
          fov: 45,
        }}
        dpr={[1, 1.5]}
        frameloop={reduceMotion ? "demand" : "always"}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "low-power",
        }}
        fallback={
          <div className="flex h-full items-center justify-center text-blue-300">
            AI Website Intelligence
          </div>
        }
      >
        <ambientLight intensity={1.5} />

        <directionalLight
          position={[4, 5, 5]}
          intensity={3}
          color="#ffffff"
        />

        <pointLight
          position={[-4, -2, -3]}
          intensity={15}
          color="#4169e1"
        />

        <Suspense fallback={null}>
          <AuditObject />

          <Sparkles
            count={35}
            scale={5}
            size={2}
            speed={reduceMotion ? 0 : 0.3}
            color="#93c5fd"
          />
        </Suspense>

      </Canvas>
    </div>
  );
}

export default AuditScene;
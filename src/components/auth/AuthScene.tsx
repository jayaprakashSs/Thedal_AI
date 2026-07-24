'use client';

import React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Line, OrbitControls, Sphere, Stars } from '@react-three/drei';
import * as THREE from 'three';

function NeuralOrb() {
  const groupRef = React.useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.15;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.15;
  });

  const points = React.useMemo(
    () => [
      new THREE.Vector3(-1.2, 0.7, -0.3),
      new THREE.Vector3(-0.35, 1.25, 0.55),
      new THREE.Vector3(1.15, 0.65, -0.15),
      new THREE.Vector3(1.25, -0.55, 0.45),
      new THREE.Vector3(0.05, -1.2, -0.4),
      new THREE.Vector3(-1.1, -0.6, 0.3),
    ],
    []
  );

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.25} floatIntensity={0.7}>
        <Sphere args={[1.1, 64, 64]}>
          <meshStandardMaterial
            color="#5eead4"
            emissive="#2dd4bf"
            emissiveIntensity={0.45}
            roughness={0.12}
            metalness={0.35}
            wireframe
          />
        </Sphere>
      </Float>

      {points.map((point, index) => (
        <mesh key={index} position={point}>
          <sphereGeometry args={[0.06, 20, 20]} />
          <meshStandardMaterial color="#eef6ff" emissive="#60a5fa" emissiveIntensity={0.9} />
        </mesh>
      ))}

      <Line points={points} color="#4da3ff" lineWidth={1.2} transparent opacity={0.65} />
    </group>
  );
}

export function AuthScene() {
  return (
    <div className="absolute inset-0">
      <Canvas camera={{ position: [0, 0, 4.5], fov: 48 }}>
        <color attach="background" args={['#04111b']} />
        <fog attach="fog" args={['#04111b', 3.5, 9]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 4, 2]} intensity={1.1} color="#c4f1ff" />
        <pointLight position={[-3, -1, 2]} intensity={1.4} color="#5eead4" />
        <pointLight position={[2.5, 1, -1]} intensity={1.2} color="#4da3ff" />
        <NeuralOrb />
        <Stars radius={45} depth={24} count={1200} factor={2.4} saturation={0} fade speed={0.75} />
        <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.45} />
      </Canvas>
    </div>
  );
}

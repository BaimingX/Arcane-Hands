import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = `
  uniform float uTime;
  uniform float uRadius;
  uniform float uRandomness;
  uniform vec3 uTargetPos; // World position of the hand
  uniform float uSize;
  
  attribute float aScale;
  attribute vec3 aRandom;

  varying vec3 vColor;

  void main() {
    vec3 pos = position;
    
    // Add noise/floating effect based on time and randomness
    pos.x += sin(uTime * aRandom.x + pos.y) * 0.1 * uRandomness;
    pos.y += cos(uTime * aRandom.y + pos.x) * 0.1 * uRandomness;
    pos.z += sin(uTime * aRandom.z) * 0.1 * uRandomness;

    // Pull towards target (Hand) based on radius logic
    // We normalize the position to get a sphere, then scale by uRadius
    vec3 dir = normalize(pos);
    
    // Interpolate between original sphere shape and target position
    // For 'COLLAPSE', uRadius gets very small. For 'CHARGE', it gets big.
    vec3 targetSphere = dir * uRadius;
    
    // Move the whole system towards the hand position
    vec3 finalPos = targetSphere + uTargetPos;

    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    
    // Size attenuation
    gl_PointSize = (uSize * aScale) * (10.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;

    // Color gradient based on distance from center of cluster
    float dist = length(targetSphere);
    vec3 color1 = vec3(0.1, 0.4, 1.0); // Blue
    vec3 color2 = vec3(0.8, 0.2, 1.0); // Purple
    vColor = mix(color1, color2, sin(dist + uTime));
  }
`;

const fragmentShader = `
  varying vec3 vColor;

  void main() {
    // Circular particle
    float strength = distance(gl_PointCoord, vec2(0.5));
    strength = 1.0 - strength;
    strength = pow(strength, 3.0);

    vec3 finalColor = vColor * strength;
    
    // Alpha fade
    if (strength < 0.01) discard;

    gl_FragColor = vec4(finalColor, strength);
  }
`;

interface MagicParticlesProps {
  count?: number;
  params: React.MutableRefObject<{
    radius: number;
    handPos: THREE.Vector3;
    spinSpeed: number;
    particleSize: number;
  }>;
}

const MagicParticles: React.FC<MagicParticlesProps> = ({ count = 5000, params }) => {
  const points = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const particlesPosition = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 3);
    const scales = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Sphere distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      const r = 2 + Math.random() * 2; // Initial spread

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      randoms[i * 3] = Math.random();
      randoms[i * 3 + 1] = Math.random();
      randoms[i * 3 + 2] = Math.random();

      scales[i] = Math.random();
    }
    return { positions, randoms, scales };
  }, [count]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uRadius: { value: 2.0 },
    uTargetPos: { value: new THREE.Vector3(0, 0, 0) },
    uRandomness: { value: 1.0 },
    uSize: { value: 8.0 }
  }), []);

  useFrame((state) => {
    const { clock } = state;
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = clock.getElapsedTime();
      
      // Update from shared params (LERPed in parent)
      shaderRef.current.uniforms.uRadius.value = params.current.radius;
      shaderRef.current.uniforms.uTargetPos.value.copy(params.current.handPos);
      shaderRef.current.uniforms.uSize.value = params.current.particleSize;
    }
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particlesPosition.positions.length / 3}
          array={particlesPosition.positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={particlesPosition.randoms.length / 3}
          array={particlesPosition.randoms}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aScale"
          count={particlesPosition.scales.length}
          array={particlesPosition.scales}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexColors
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
      />
    </points>
  );
};

export default MagicParticles;

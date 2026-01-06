import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const sigilVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const sigilFragmentShader = `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  // Function to draw a ring
  float ring(vec2 uv, float r, float width) {
    float d = length(uv);
    return smoothstep(width, 0.0, abs(d - r));
  }

  // Function to draw polygon/star shapes
  float shape(vec2 uv, int n, float r) {
    float a = atan(uv.x, uv.y) + uTime * 0.2;
    float r_new = length(uv);
    float d = cos(floor(0.5 + a / (6.28318 / float(n))) * (6.28318 / float(n)) - a) * r_new;
    return smoothstep(0.01, 0.0, abs(d - r));
  }

  void main() {
    vec2 uv = vUv * 2.0 - 1.0; // center at 0,0
    
    vec3 col = vec3(0.0);
    
    // Rotating Rings
    float r1 = ring(uv, 0.45, 0.005);
    float r2 = ring(uv, 0.48 + sin(uTime * 2.0)*0.01, 0.002);
    
    // Inner geometric shapes
    float s1 = shape(uv, 3, 0.25); // Triangle
    float s2 = shape(uv, 6, 0.35); // Hexagon
    
    // Add pulsing glow
    float glow = 0.02 / length(uv);
    
    col = uColor * (r1 + r2 + s1 + s2 + glow * 0.5);
    
    // Mask outer edges
    float mask = 1.0 - smoothstep(0.48, 0.5, length(uv));
    
    gl_FragColor = vec4(col, (r1 + r2 + s1 + s2 + glow * 0.2) * uOpacity * mask);
  }
`;

interface MagicSigilProps {
  params: React.MutableRefObject<{
    sigilOpacity: number;
    handPos: THREE.Vector3;
    rotation: number;
  }>;
}

const MagicSigil: React.FC<MagicSigilProps> = ({ params }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uOpacity: { value: 0 },
    uColor: { value: new THREE.Color('#4d9aff') }
  }), []);

  useFrame((state) => {
    if (materialRef.current && meshRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
      materialRef.current.uniforms.uOpacity.value = params.current.sigilOpacity;
      
      // Update position to follow hand, slightly behind particles
      const hand = params.current.handPos;
      meshRef.current.position.set(hand.x, hand.y, hand.z - 0.5);
      
      // Rotate the whole plane for extra effect
      meshRef.current.rotation.z = -params.current.rotation;
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[3, 3]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={sigilVertexShader}
        fragmentShader={sigilFragmentShader}
        uniforms={uniforms}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

export default MagicSigil;

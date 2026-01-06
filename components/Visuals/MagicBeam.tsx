import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GestureType } from '../../types';

interface MagicBeamProps {
    params: React.MutableRefObject<{
        videoOpacity: number;
        handPos: THREE.Vector3;
        rotation: number;
    }>;
    gesture: GestureType;
}

const MagicBeam: React.FC<MagicBeamProps> = ({ params, gesture }) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const materialRef = useRef<THREE.ShaderMaterial>(null);

    // Active only for Thumb_Up as requested (3.mp4 light shoots out)
    const isActive = gesture === GestureType.Thumb_Up;

    useFrame((state) => {
        if (meshRef.current && materialRef.current) {
            const hand = params.current.handPos;

            // Position: Start from hand, extend forward (negative Z)
            // Cylinder is centered, so move it forward by half length
            const length = 20;
            meshRef.current.position.set(hand.x, hand.y, hand.z - length / 2);

            // Rotation: Rotate 90 deg around X to align with Z axis?
            // Default cylinder is Y-up. To point along Z, rotate X by PI/2.
            meshRef.current.rotation.x = Math.PI / 2;

            // Animate visibility
            const currentOpacity = materialRef.current.uniforms.uOpacity.value;
            const targetOpacity = isActive ? 0.8 : 0.0;
            materialRef.current.uniforms.uOpacity.value = THREE.MathUtils.lerp(currentOpacity, targetOpacity, 0.1);
            meshRef.current.visible = materialRef.current.uniforms.uOpacity.value > 0.01;

            // Animate scrolling texture/shader
            materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
        }
    });

    // Shader for energy beam effect
    const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

    const fragmentShader = `
    uniform float uTime;
    uniform float uOpacity;
    varying vec2 vUv;

    void main() {
      // Create a scrolling beam effect
      float beam = sin((vUv.x * 20.0) - (uTime * 10.0)); // High frequency lines moving fast
      beam = pow(abs(beam), 3.0); // Sharpen lines
      
      // Core glow
      float core = 1.0 - abs(vUv.x - 0.5) * 2.0;
      core = pow(core, 4.0);

      // Gradient fade out at the end (far Z is vUv.y 0 or 1 depending on mapping)
      // Cylinder UVs: y goes from bottom to top. 
      float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);

      // Color: Cyan/Blue to match typical sci-fi or the "light" of 3.mp4
      vec3 color = vec3(0.2, 0.6, 1.0);
      
      // Combine
      float alpha = (beam * 0.5 + core) * fade * uOpacity;
      
      gl_FragColor = vec4(color, alpha);
    }
  `;

    return (
        <mesh ref={meshRef}>
            {/* Radius top/bottom, height, segments */}
            <cylinderGeometry args={[0.5, 2.0, 20, 16, 1, true]} />
            {/* 
         Note: Cylinder args=(radiusTop, radiusBottom, height, ...)
         We want a beam that might expand? Or straight?
         Let's make it expand slightly: 0.5 to 2.0
      */}
            <shaderMaterial
                ref={materialRef}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                side={THREE.DoubleSide}
                uniforms={{
                    uTime: { value: 0 },
                    uOpacity: { value: 0 }
                }}
            />
        </mesh>
    );
};

export default MagicBeam;

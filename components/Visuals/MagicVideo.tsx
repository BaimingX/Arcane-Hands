import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useVideoTexture, Html } from '@react-three/drei';
import * as THREE from 'three';
import { GestureType } from '../../types';

interface MagicVideoProps {
  params: React.MutableRefObject<{
    videoOpacity: number;
    handPos: THREE.Vector3;
    rotation: number;
  }>;
  gesture: GestureType;
}

const MagicVideo: React.FC<MagicVideoProps> = ({ params, gesture }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [aspect, setAspect] = useState(1);

  // Load all 4 video textures constantly so they are ready
  // We can mute them or pause them if needed, but for instant switch, playing all is easier if performance allows.
  // Or at least have them loaded.
  // Note: useVideoTexture defaults to autoPlay=true.
  const tex1 = useVideoTexture('/1.mp4');
  const tex2 = useVideoTexture('/2.mp4');
  const tex3 = useVideoTexture('/3.mp4');
  const tex4 = useVideoTexture('/4.mp4');

  // Map gesture to texture
  let activeTexture = tex2; // Default to 2.mp4
  if (gesture === GestureType.Pointing_Up) activeTexture = tex1;
  else if (gesture === GestureType.Thumb_Up) activeTexture = tex3;
  else if (gesture === GestureType.OK) activeTexture = tex4;
  else if (gesture === GestureType.ILoveYou) activeTexture = tex2;
  else activeTexture = tex2;

  useEffect(() => {
    // Configure textures
    [tex1, tex2, tex3, tex4].forEach(t => {
      if (t) {
        t.colorSpace = THREE.SRGBColorSpace;
      }
    });

    // Update aspect from active
    if (activeTexture && activeTexture.image) {
      const { videoWidth, videoHeight } = activeTexture.image;
      if (videoWidth && videoHeight) {
        setAspect(videoWidth / videoHeight);
      }
    }
  }, [activeTexture, tex1, tex2, tex3, tex4]);

  useFrame(() => {
    if (meshRef.current) {
      // Follow hand position
      const hand = params.current.handPos;
      meshRef.current.position.set(hand.x, hand.y, hand.z - 0.5);

      // Update opacity
      const opacity = params.current.videoOpacity;
      if (Array.isArray(meshRef.current.material)) {
        // handle array
      } else {
        const mat = meshRef.current.material as THREE.Material;
        mat.opacity = opacity;
        mat.visible = opacity > 0.01;
      }
    }
  });

  const size = 5.0;

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[size * aspect, size]} />
      <meshBasicMaterial
        map={activeTexture}
        side={THREE.DoubleSide}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
};

export default MagicVideo;

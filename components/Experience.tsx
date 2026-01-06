import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import MagicParticles from './Visuals/MagicParticles';
import MagicSigil from './Visuals/MagicSigil';
import MagicVideo from './Visuals/MagicVideo';
import MagicBeam from './Visuals/MagicBeam';
import GamepadExperience from './Visuals/GamepadExperience';
import TarotExperience from './Visuals/TarotExperience';
import StarField from './Visuals/StarField';
import { GestureResult, GestureType, MagicState, ProjectType } from '../types';

interface ExperienceProps {
  gestureData: GestureResult | null;
  project: ProjectType;
}

const StateManager: React.FC<{
  gestureData: GestureResult | null;
  sharedParams: React.MutableRefObject<any>;
}> = ({ gestureData, sharedParams }) => {

  // Internal state tracking for smooth transitions
  const targetValues = useRef({
    radius: 1.5,
    particleSize: 10.0,
    sigilOpacity: 0.0,
    videoOpacity: 0.0,
    spinSpeed: 0.5,
  });

  useFrame((state) => {
    const { width, height } = state.viewport;

    // 1. Determine Target State based on Gesture
    const gesture = gestureData?.gesture || GestureType.None;

    // Map hand coordinates (0-1) to viewport coordinates
    // MediaPipe: x (0 left -> 1 right), y (0 top -> 1 bottom)
    // ThreeJS: x (0 center), y (0 center)
    let targetHandPos = new THREE.Vector3(0, 0, 0);

    if (gestureData && gestureData.landmarks && gestureData.landmarks.length > 0) {
      const hand = gestureData.landmarks[9]; // Middle finger knuckle is a good center
      // Flip X because webcam is usually mirrored for user
      const x = -(hand.x - 0.5) * width;
      const y = -(hand.y - 0.5) * height;
      targetHandPos.set(x, y, 0);
    }

    // State Logic
    // State Logic
    if (gesture === GestureType.Open_Palm) {
      // CHARGE State
      targetValues.current.radius = 2.5;
      targetValues.current.particleSize = 15.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 0.0;
      targetValues.current.spinSpeed = 1.0;
    } else if (gesture === GestureType.Victory) {
      // CAST State (Sigil)
      targetValues.current.radius = 3.5;
      targetValues.current.particleSize = 8.0;
      targetValues.current.sigilOpacity = 1.0;
      targetValues.current.videoOpacity = 0.0;
      targetValues.current.spinSpeed = 3.0;
    } else if (gesture === GestureType.ILoveYou) {
      // Plays 2.mp4
      targetValues.current.radius = 3.5;
      targetValues.current.particleSize = 8.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 1.0;
      targetValues.current.spinSpeed = 3.0;
    } else if (gesture === GestureType.Pointing_Up) {
      // Play 1.mp4
      targetValues.current.radius = 3.5;
      targetValues.current.particleSize = 8.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 1.0;
      targetValues.current.spinSpeed = 2.0;
    } else if (gesture === GestureType.Thumb_Up) {
      // Play 3.mp4
      targetValues.current.radius = 3.5;
      targetValues.current.particleSize = 8.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 1.0;
      targetValues.current.spinSpeed = 2.0;
    } else if (gesture === GestureType.OK) {
      // Play 4.mp4
      targetValues.current.radius = 3.5;
      targetValues.current.particleSize = 8.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 1.0;
      targetValues.current.spinSpeed = 2.0;
    } else if (gesture === GestureType.Closed_Fist) {
      // COLLAPSE
      targetValues.current.radius = 0.2;
      targetValues.current.particleSize = 30.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 0.0;
      targetValues.current.spinSpeed = 8.0;
    } else {
      // IDLE
      targetValues.current.radius = 1.5;
      targetValues.current.particleSize = 5.0;
      targetValues.current.sigilOpacity = 0.0;
      targetValues.current.videoOpacity = 0.0;
      targetValues.current.spinSpeed = 0.5;
    }

    // 2. LERP towards targets (Smoothing)
    const lerpFactor = 0.1;

    sharedParams.current.radius = THREE.MathUtils.lerp(sharedParams.current.radius, targetValues.current.radius, lerpFactor);
    sharedParams.current.particleSize = THREE.MathUtils.lerp(sharedParams.current.particleSize, targetValues.current.particleSize, lerpFactor);
    sharedParams.current.sigilOpacity = THREE.MathUtils.lerp(sharedParams.current.sigilOpacity, targetValues.current.sigilOpacity, lerpFactor * 0.5); // Slower fade
    sharedParams.current.videoOpacity = THREE.MathUtils.lerp(sharedParams.current.videoOpacity, targetValues.current.videoOpacity, lerpFactor * 0.5);
    sharedParams.current.spinSpeed = THREE.MathUtils.lerp(sharedParams.current.spinSpeed, targetValues.current.spinSpeed, lerpFactor);

    // Smoothly move hand position
    sharedParams.current.handPos.lerp(targetHandPos, 0.2); // Faster lerp for position tracking

    // Accumulate rotation
    sharedParams.current.rotation += sharedParams.current.spinSpeed * 0.01;
  });

  return null;
};

const Experience: React.FC<ExperienceProps> = ({ gestureData, project }) => {
  // Shared Mutable params that R3F components read from directly to avoid React Re-renders
  const sharedParams = useRef({
    radius: 1.5,
    handPos: new THREE.Vector3(0, 0, 0),
    spinSpeed: 0.5,
    particleSize: 10.0,
    sigilOpacity: 0.0,
    videoOpacity: 0.0,
    rotation: 0
  });

  return (
    <div className="w-full h-full relative">
      <Canvas camera={{ position: [0, 0, 5], fov: 75 }} gl={{ alpha: true, antialias: false }}>
        {project === 'magic' && (
          <>
            <StateManager gestureData={gestureData} sharedParams={sharedParams} />
            <MagicParticles count={8000} params={sharedParams} />
            <MagicSigil params={sharedParams} />
            <MagicVideo params={sharedParams} gesture={gestureData?.gesture || GestureType.None} />
            <MagicBeam params={sharedParams} gesture={gestureData?.gesture || GestureType.None} />
          </>
        )}

        {project === 'gamepad' && (
          <GamepadExperience gestureData={gestureData} />
        )}

        {project === 'tarot' && (
          <>
            {/* Starry Background */}
            <StarField />
            {/* Tarot Interaction */}
            <TarotExperience gestureData={gestureData} />
          </>
        )}

        {project === 'magic' && <color attach="background" args={['#000000']} />}
        {project === 'tarot' && <color attach="background" args={['#000000']} />}

        {project === 'magic' && (
          <EffectComposer enableNormalPass={false}>
            <Bloom luminanceThreshold={0.2} mipmapBlur intensity={1.5} radius={0.5} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
};

export default Experience;

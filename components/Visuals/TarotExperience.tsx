import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GestureResult, GestureType } from '../../types';
import { useSpring, animated, config } from '@react-spring/three';
import { PerspectiveCamera, Html } from '@react-three/drei';

interface TarotExperienceProps {
    gestureData: GestureResult | null;
}

// A subset of cards to demonstrate functionality (Full list would be 78)
const CARD_FILES = [
    'major_00_Fool.jpg', 'major_01_Magician.jpg', 'major_02_High_Priestess.jpg',
    'major_03_Empress.jpg', 'major_05_Hierophant.jpg', 'major_06_Lovers.jpg',
    'major_07_Chariot.jpg', 'major_08_Strength.jpg', 'major_09_Hermit.jpg',
    'major_10_Wheel_of_Fortune.jpg', 'major_11_Justice.jpg', 'major_12_Hanged_Man.jpg',
    'major_14_Temperance.jpg', 'major_15_Devil.jpg', 'major_16_Tower.jpg',
    'major_17_Star.jpg', 'major_18_Moon.jpg', 'major_19_Sun.jpg',
    'major_20_Judgement.jpg', 'major_21_World.jpg'
];

const RADIUS = 4.5; // Radius of the carousel
const CARD_WIDTH = 1.0;
const CARD_HEIGHT = 1.7;

const TarotCard: React.FC<{
    url: string;
    index: number;
    total: number;
    rotation: number;
    revealedIndex: number | null;
}> = ({ url, index, total, rotation, revealedIndex }) => {
    const texture = useLoader(THREE.TextureLoader, `/big/${url}`);

    const backTexture = useLoader(THREE.TextureLoader, '/card_back.png');

    // Calculate position on cylinder
    const angleStep = (Math.PI * 2) / total;
    // Offset by PI so index 0 is in front (z = -R) when rotation is 0
    const angle = index * angleStep + rotation + Math.PI;

    const posX = Math.sin(angle) * RADIUS;
    const posZ = Math.cos(angle) * RADIUS; // Center is (0,0,0)
    const rotY = angle;

    // Reveal Animation
    const isSelected = revealedIndex === index;
    const { flip } = useSpring({
        flip: isSelected ? 1 : 0,
        config: config.molasses
    });

    return (
        <group position={[posX, 0, posZ]} rotation={[0, rotY, 0]}>
            {/* 
                Rotation Logic:
                f=0 -> Rot 0. Group Z+ faces Outward (Away from Center).
                       Back Mesh (Local -Z) faces Inward (Towards User). -> VISIBLE
                f=1 -> Rot PI. Group Z+ faces Inward (Towards User).
                       Front Mesh (Local Z+) faces Inward. -> VISIBLE
             */}
            <animated.group rotation-y={flip.to(f => f * Math.PI)}>
                {/* Back of Card - Mystical Texture */}
                <mesh position={[0, 0, -0.01]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
                    <meshBasicMaterial map={backTexture} />
                </mesh>

                {/* Front of Card */}
                <mesh position={[0, 0, 0.01]}>
                    <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
                    <meshBasicMaterial map={texture} side={THREE.FrontSide} />
                </mesh>
            </animated.group>
        </group>
    );
};

const TarotExperience: React.FC<TarotExperienceProps> = ({ gestureData }) => {
    const [rotation, setRotation] = useState(0);
    const [revealedIndex, setRevealedIndex] = useState<number | null>(null);
    const lastHandX = useRef<number | null>(null);
    const velocity = useRef(0);
    const isDragging = useRef(false);

    // Smoothing Refs
    const smoothedHandX = useRef<number | null>(null);

    useFrame((state, delta) => {
        const angleStep = (Math.PI * 2) / CARD_FILES.length;

        if (gestureData?.landmarks && gestureData.landmarks.length > 0) {
            const rawHandX = gestureData.landmarks[8].x; // Index finger tip
            const thumbTip = gestureData.landmarks[4];
            const indexTip = gestureData.landmarks[8];

            // Smooth the hand input
            if (smoothedHandX.current === null) {
                smoothedHandX.current = rawHandX;
            } else {
                // Lerp factor: Lower = smoother but more laggy. 0.15 is a good balance.
                smoothedHandX.current = THREE.MathUtils.lerp(smoothedHandX.current, rawHandX, 0.15);
            }

            const handX = smoothedHandX.current;

            // Calculate Pinch Distance (Thumb Tip to Index Tip)
            const pinchDist = Math.sqrt(
                Math.pow(thumbTip.x - indexTip.x, 2) +
                Math.pow(thumbTip.y - indexTip.y, 2)
            );
            const isPinching = pinchDist < 0.05; // Threshold for pinch

            // Pinch-to-Drag Logic
            if (isPinching) {
                if (lastHandX.current !== null) {
                    const dx = handX - lastHandX.current;
                    const sensitivity = 4.0; // Slightly reduced from 5.0 for weight
                    // Invert direction for "Direct Manipulation" feel
                    velocity.current = -dx * sensitivity;
                    setRotation(r => r + velocity.current);

                    isDragging.current = true;
                    setRevealedIndex(null); // Hide if moving
                }
                lastHandX.current = handX; // Update ref with SMOOTHED position
            } else {
                // Not pinching
                lastHandX.current = null; // Reset grab point
                smoothedHandX.current = null; // Reset smoothing to avoid jump on next grab
                isDragging.current = false;
            }

            // Reveal Logic (Open Palm) - Reset check if not moving
            // The card IN FRONT is the one at angle PI (due to logic above).
            // angle = index*step + rotation + PI.
            // We want angle = PI (k*2PI + PI).
            // index*step + rotation = 0 (mod 2PI).
            // So -rotation = index*step.
            let currentRotCorrected = (-rotation) % (Math.PI * 2);
            if (currentRotCorrected < 0) currentRotCorrected += Math.PI * 2;

            const exactIndex = currentRotCorrected / angleStep;
            const centerIndex = Math.round(exactIndex) % CARD_FILES.length;

            if (gestureData.gesture === GestureType.Open_Palm && Math.abs(velocity.current) < 0.01 && !isPinching) {
                if (revealedIndex !== centerIndex) {
                    setRevealedIndex(centerIndex);
                }
            }

        } else {
            lastHandX.current = null;
            smoothedHandX.current = null;
            isDragging.current = false;
        }

        // Inertia & Snapping (only when NOT dragging)
        if (!isDragging.current) {
            // Decelerate
            velocity.current *= 0.92; // More friction (was 0.95) for less "slippery" feel

            if (Math.abs(velocity.current) < 0.001) {
                velocity.current = 0;

                // Snap to nearest slot
                const currentRot = rotation;
                const snapTarget = Math.round(currentRot / angleStep) * angleStep;

                // Lerp to snap target
                setRotation(r => THREE.MathUtils.lerp(r, snapTarget, 0.1));
            } else {
                setRotation(r => r + velocity.current);
            }
        }
    });

    return (
        <group position={[0, 0, 0]}>
            <PerspectiveCamera makeDefault position={[0, 0, 0]} fov={75} />

            {/* Brighter Lights for visibility against dark bg */}
            <ambientLight intensity={1.5} />
            <pointLight position={[0, 2, 2]} intensity={2.0} />
            <pointLight position={[-2, 1, 2]} intensity={1.0} color="#a0d8ef" />

            {/* Carousel */}
            {CARD_FILES.map((file, i) => (
                <TarotCard
                    key={file}
                    url={file}
                    index={i}
                    total={CARD_FILES.length}
                    rotation={rotation}
                    revealedIndex={revealedIndex}
                />
            ))}

            {/* Visual Cursor */}
            {gestureData?.landmarks && gestureData.landmarks.length > 0 && (
                <mesh position={[
                    (gestureData.landmarks[8].x * -10) + 5, // Map 0..1 to -5..5 approx, inverted X
                    (gestureData.landmarks[8].y * -8) + 4,  // Map Y
                    0
                ]}>
                    <sphereGeometry args={[0.1, 16, 16]} />
                    <meshBasicMaterial
                        color={
                            Math.sqrt(
                                Math.pow(gestureData.landmarks[4].x - gestureData.landmarks[8].x, 2) +
                                Math.pow(gestureData.landmarks[4].y - gestureData.landmarks[8].y, 2)
                            ) < 0.05 ? "#00ff00" : "#ffffff" // Green when pinching, White otherwise
                        }
                        transparent
                        opacity={0.8}
                    />
                </mesh>
            )}



            {/* Selection Slot Indicator - In front of User (z = -R)*/}
            <mesh position={[0, -1.2, -RADIUS + 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3, 0.35, 32]} />
                <meshBasicMaterial color="#ffff00" transparent opacity={0.5} />
            </mesh>

            {/* Pinch Hint / Cursor could go here */}
        </group>
    );
};

export default TarotExperience;

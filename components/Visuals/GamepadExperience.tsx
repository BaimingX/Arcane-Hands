import React, { useRef, useEffect, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { GestureResult, GestureType } from '../../types';

interface GamepadExperienceProps {
    gestureData: GestureResult | null;
}

const FRAME_COUNT = 306;
const PAD_ZEROS = 4;

const GamepadExperience: React.FC<GamepadExperienceProps> = ({ gestureData }) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const [currentFrame, setCurrentFrame] = useState(1);

    // Loading State
    const [loadedCount, setLoadedCount] = useState(0);
    const [loadError, setLoadError] = useState<string | null>(null);
    const textureMap = useRef<Record<number, THREE.Texture>>({});

    // We use a dedicated loader instance
    const textureLoader = useMemo(() => new THREE.TextureLoader(), []);

    useEffect(() => {
        let isMounted = true;
        let loadTimeout: NodeJS.Timeout;

        const loadBatch = async () => {
            // Timeout check: If nothing loads in 8s, show error
            loadTimeout = setTimeout(() => {
                if (loadedCount === 0 && isMounted) {
                    setLoadError("Loading timed out. Check connection or files.");
                }
            }, 8000);

            // Load first frame immediately for instant feedback
            const firstUrl = `/shoubin_frames/0001.jpg`;
            textureLoader.load(firstUrl, (tex) => {
                if (!isMounted) return;
                clearTimeout(loadTimeout); // First frame success!
                console.log("Frame 1 loaded successfully");

                tex.colorSpace = THREE.SRGBColorSpace;
                tex.generateMipmaps = false;
                tex.minFilter = THREE.LinearFilter;
                textureMap.current[1] = tex;
                setLoadedCount(prev => prev + 1);
            }, undefined, (err) => {
                console.error("Failed to load frame 1", err);
                if (isMounted) {
                    // Try waiting anyway, but it's bad sign
                    // setLoadError("Failed to load start frame.");
                }
            });

            // Load the rest in chunks
            const CHUNK_SIZE = 10;
            for (let i = 2; i <= FRAME_COUNT; i += CHUNK_SIZE) {
                if (!isMounted) break;

                const promises = [];
                for (let j = i; j < i + CHUNK_SIZE && j <= FRAME_COUNT; j++) {
                    const numStr = j.toString().padStart(PAD_ZEROS, '0');
                    const url = `/shoubin_frames/${numStr}.jpg`;

                    promises.push(new Promise<void>((resolve) => {
                        textureLoader.load(url, (tex) => {
                            if (!isMounted) return;
                            tex.colorSpace = THREE.SRGBColorSpace;
                            tex.generateMipmaps = false;
                            tex.minFilter = THREE.LinearFilter;
                            textureMap.current[j] = tex;
                            setLoadedCount(prev => prev + 1);
                            resolve();
                        }, undefined, () => {
                            // Silent fail for middle frames to avoid spam, just skip
                            resolve();
                        });
                    }));
                }

                await Promise.all(promises);
                if (i % 20 === 0) await new Promise(r => setTimeout(r, 10));
            }
        };

        loadBatch();

        return () => {
            isMounted = false;
            clearTimeout(loadTimeout);
            Object.values(textureMap.current).forEach(t => t.dispose());
            textureMap.current = {};
        };
    }, []);

    useFrame((state, delta) => {
        const gesture = gestureData?.gesture || GestureType.None;
        const speed = 60 * delta;

        if (gesture === GestureType.Open_Palm) {
            setCurrentFrame(prev => Math.min(FRAME_COUNT, prev + speed));
        } else if (gesture === GestureType.Closed_Fist) {
            setCurrentFrame(prev => Math.max(1, prev - speed));
        }
    });

    // Rendering Logic
    const targetIndex = Math.floor(currentFrame);

    // Fallback search
    let textureToRender = textureMap.current[targetIndex];
    if (!textureToRender) {
        for (let i = targetIndex; i >= 1; i--) {
            if (textureMap.current[i]) {
                textureToRender = textureMap.current[i];
                break;
            }
        }
    }
    if (!textureToRender && loadedCount > 0) {
        for (let i = targetIndex; i <= FRAME_COUNT; i++) {
            if (textureMap.current[i]) {
                textureToRender = textureMap.current[i];
                break;
            }
        }
    }

    const aspect = 1.693;

    return (
        <group position={[0, 0, 0]}>
            <mesh ref={meshRef}>
                <planeGeometry args={[5 * aspect, 5]} />
                <meshBasicMaterial
                    map={textureToRender || undefined}
                    color={textureToRender ? "white" : "white"}
                    opacity={textureToRender ? 1 : 0}
                    transparent={true}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Error Message */}
            {loadError && (
                <Html position={[0, 0, 0]} center>
                    <div className="bg-red-500/80 text-white p-4 rounded-xl backdrop-blur-md border border-white/20">
                        <p className="font-bold">⚠️ Error</p>
                        <p className="text-sm">{loadError}</p>
                    </div>
                </Html>
            )}

            {/* Progress Indicator */}
            {!loadError && loadedCount < FRAME_COUNT && (
                <Html position={[0, -3, 0]} center>
                    <div className="bg-black/50 text-white px-4 py-2 rounded-full text-xs font-mono border border-white/20 backdrop-blur-md transition-all">
                        {loadedCount === 0 ? "Initializing..." : `Loading: ${Math.round((loadedCount / FRAME_COUNT) * 100)}%`}
                    </div>
                </Html>
            )}
        </group>
    );
};

export default GamepadExperience;

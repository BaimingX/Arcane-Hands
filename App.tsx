import React, { useEffect, useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { initializeGestureRecognizer, detectGesture, detectCustomGesture } from './services/gestureService';
import { GestureResult, GestureType } from './types';
import { DrawingUtils, GestureRecognizer } from "@mediapipe/tasks-vision";

// Pages
import MagicPage from './pages/MagicPage';
import GamepadPage from './pages/GamepadPage';
import TarotPage from './pages/TarotPage';

// Debounce/Stabilization config
const HISTORY_SIZE = 8;
const CONFIDENCE_THRESHOLD = 0.5;

const AppContent = () => {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [gestureResult, setGestureResult] = useState<GestureResult | null>(null);
  const [debugMode, setDebugMode] = useState(false);
  const location = useLocation();

  // Determine background color based on route
  const isGamepad = location.pathname === '/gamepad';
  const bgClass = isGamepad ? 'bg-white text-black' : 'bg-black text-white';

  // History buffer for stabilization
  const gestureHistory = useRef<string[]>([]);

  useEffect(() => {
    const init = async () => {
      try {
        await initializeGestureRecognizer();
        setLoading(false);
      } catch (e) {
        console.error("Failed to load MediaPipe", e);
      }
    };
    init();
  }, []);

  const runDetection = useCallback(() => {
    if (!webcamRef.current || !webcamRef.current.video) return;

    const video = webcamRef.current.video;

    if (video.readyState === 4) {
      const result = detectGesture(video);

      // Draw landmarks
      if (canvasRef.current && result && result.landmarks && result.landmarks.length > 0) {
        const ctx = canvasRef.current.getContext("2d");

        // Sync canvas size to video size
        canvasRef.current.width = video.videoWidth;
        canvasRef.current.height = video.videoHeight;

        if (ctx) {
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          const drawingUtils = new DrawingUtils(ctx);
          for (const landmarks of result.landmarks) {
            drawingUtils.drawConnectors(
              landmarks,
              GestureRecognizer.HAND_CONNECTIONS,
              { color: "#FF0000", lineWidth: 5 }
            );
            drawingUtils.drawLandmarks(landmarks, {
              color: "#00FF00",
              lineWidth: 2
            });
          }
        }
      } else if (canvasRef.current) {
        // Clear if no result
        const ctx = canvasRef.current.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
      }

      if (result && result.gestures.length > 0) {
        const topGesture = result.gestures[0][0];
        let category = topGesture.categoryName;
        const score = topGesture.score;

        // Custom Gesture Check
        const customGesture = detectCustomGesture(result.landmarks[0]);
        if (customGesture) {
          category = customGesture;
        }

        // Push to history
        if (score > CONFIDENCE_THRESHOLD) {
          gestureHistory.current.push(category);
        } else {
          gestureHistory.current.push(GestureType.None);
        }

        if (gestureHistory.current.length > HISTORY_SIZE) {
          gestureHistory.current.shift();
        }

        // Calculate Mode (Most frequent gesture in history)
        const frequency: Record<string, number> = {};
        let maxFreq = 0;
        let stableGesture = GestureType.None;

        gestureHistory.current.forEach(g => {
          frequency[g] = (frequency[g] || 0) + 1;
          if (frequency[g] > maxFreq) {
            maxFreq = frequency[g];
            stableGesture = g as GestureType;
          }
        });

        // Update state
        setGestureResult({
          gesture: stableGesture,
          confidence: score,
          landmarks: result.landmarks[0] || []
        });
      } else {
        // No hand detected
        setGestureResult(prev => prev ? { ...prev, gesture: GestureType.None } : null);
      }
    }

    // Throttle detection to ~30 FPS to save CPU for WebGL
    requestAnimationFrame(runDetection);
  }, []);

  useEffect(() => {
    if (!loading) {
      runDetection();
    }
  }, [loading, runDetection]);

  return (
    <div className={`w-full h-screen ${bgClass} overflow-hidden relative font-sans select-none transition-colors duration-500`}>

      {/* Hidden Webcam Input - only used for computer vision */}
      {/* Webcam Input - Bottom Left */}
      <div className="absolute bottom-4 left-4 z-50 w-64 rounded-xl overflow-hidden border-2 border-white/20 shadow-[0_0_20px_rgba(0,0,0,0.5)] bg-black/50 backdrop-blur-sm">
        <div className="relative w-full pb-[75%]"> {/* 4:3 Aspect Ratio */}
          <Webcam
            ref={webcamRef}
            className="absolute inset-0 w-full h-full transform scale-x-[-1]"
            mirrored
            videoConstraints={{ facingMode: "user" }}
          />
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full transform scale-x-[-1]"
          />
        </div>
      </div>

      {/* 3D Scene Layer via Router */}
      <div className="absolute inset-0 z-10">
        <Routes>
          <Route path="/magic" element={<MagicPage gestureData={gestureResult} />} />
          <Route path="/gamepad" element={<GamepadPage gestureData={gestureResult} />} />
          <Route path="/tarot" element={<TarotPage gestureData={gestureResult} />} />
          <Route path="*" element={<Navigate to="/magic" replace />} />
        </Routes>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-20 pointer-events-none p-6 flex flex-col justify-between">

        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="pointer-events-auto">
            <div className="flex gap-2 mb-2">
              <NavLink
                to="/magic"
                className={({ isActive }) => `px-3 py-1 text-sm rounded-lg transition ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/50' : 'bg-white/10 text-gray-400 hover:bg-white/20'} `}
              >
                🔮 Magic Spells
              </NavLink>
              <NavLink
                to="/gamepad"
                className={({ isActive }) => `px-3 py-1 text-sm rounded-lg transition ${isActive ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/50' : 'bg-purple-100/50 text-gray-700 hover:bg-purple-100'} `}
              >
                🎮 Gamepad Assembly
              </NavLink>
              <NavLink
                to="/tarot"
                className={({ isActive }) => `px-3 py-1 text-sm rounded-lg transition ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/50' : 'bg-white/10 text-gray-400 hover:bg-white/20'} `}
              >
                🔮 Tarot Reading
              </NavLink>
            </div>

            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Arcane Hands
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Powered by MediaPipe & R3F
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={() => setDebugMode(!debugMode)}
              className="pointer-events-auto text-xs border border-white/20 px-3 py-1 rounded-full hover:bg-white/10 transition"
            >
              {debugMode ? 'Hide Debug' : 'Show Debug'}
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-xl">Summoning AI Models...</p>
            </div>
          </div>
        )}

        {/* Instruction / State Display */}
        <div className="text-center pb-10 pointer-events-none">
          {!loading && (
            <Routes>
              {/* Magic Mode Instructions */}
              <Route path="/magic" element={
                <div className={`transition-opacity duration-500 ${gestureResult?.gesture !== GestureType.None ? 'opacity-100' : 'opacity-60'} `}>
                  <p className="text-lg font-medium tracking-widest uppercase text-blue-300 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
                    Current Spell: {gestureResult?.gesture || "Waiting..."}
                  </p>
                  <div className="flex gap-4 justify-center mt-2 text-xs text-gray-500">
                    <span>🖐 Open Palm (Charge)</span>
                    <span>✌️ Victory (Cast)</span>
                    <span>✊ Closed Fist (Collapse)</span>
                  </div>
                </div>
              } />

              {/* Gamepad Mode Instructions */}
              <Route path="/gamepad" element={
                <div className="opacity-100">
                  <p className="text-lg font-bold text-purple-600 drop-shadow-md">
                    Assembly Instructions
                  </p>
                  <div className="flex gap-4 justify-center mt-2 text-sm text-gray-500">
                    <span className={gestureResult?.gesture === GestureType.Open_Palm ? "text-purple-800 font-bold" : ""}>
                      🖐 Open Palm: Forward
                    </span>
                    <span className={gestureResult?.gesture === GestureType.Closed_Fist ? "text-purple-800 font-bold" : ""}>
                      ✊ Fist: Backward
                    </span>
                  </div>
                </div>
              } />

              {/* Tarot Mode Instructions */}
              <Route path="/tarot" element={
                <div className="opacity-100">
                  <p className="text-lg font-bold text-indigo-300 drop-shadow-md">
                    Mystic Reader
                  </p>
                  <div className="flex gap-6 justify-center mt-2 text-sm text-gray-300">
                    <span>
                      🤏 Pinch & Drag: Rotate
                    </span>
                    <span className={gestureResult?.gesture === GestureType.Open_Palm ? "text-yellow-400 font-bold" : ""}>
                      🤚 Open Palm: Reveal
                    </span>
                  </div>
                </div>
              } />
            </Routes>
          )}
        </div>

        {/* Debug Panel */}
        {debugMode && gestureResult && (
          <div className="absolute top-24 right-6 bg-black/50 p-4 rounded-lg backdrop-blur-md text-xs font-mono border border-white/10 w-64 text-white">
            <div className="mb-2 font-bold text-gray-300">Telemetry</div>
            <div className="flex justify-between">
              <span>Confidence:</span>
              <span className={gestureResult.confidence > 0.7 ? "text-green-400" : "text-yellow-400"}>
                {(gestureResult.confidence * 100).toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Hand X:</span>
              <span>{gestureResult.landmarks[0]?.x.toFixed(2) || 'N/A'}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Hand Y:</span>
              <span>{gestureResult.landmarks[0]?.y.toFixed(2) || 'N/A'}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span>Points:</span>
              <span>{gestureResult.landmarks.length}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const App = () => {
  return (
    <Router>
      <AppContent />
    </Router>
  );
};

export default App;

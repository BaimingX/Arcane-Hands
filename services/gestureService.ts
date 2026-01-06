import { FilesetResolver, GestureRecognizer, DrawingUtils } from "@mediapipe/tasks-vision";

let gestureRecognizer: GestureRecognizer | null = null;

export const initializeGestureRecognizer = async (): Promise<void> => {
  if (gestureRecognizer) return;

  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
  );

  gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });
};

export const detectGesture = (video: HTMLVideoElement): any => {
  if (!gestureRecognizer) return null;
  // Only detect if video has data
  if (video.currentTime > 0 && !video.paused && !video.ended) {
    return gestureRecognizer.recognizeForVideo(video, Date.now());
  }
  return null;
};
// Custom gesture detection logic
export const detectCustomGesture = (landmarks: any[]): string | null => {
  if (!landmarks || landmarks.length < 21) return null;

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const wrist = landmarks[0];

  // distance function
  const dist = (p1: any, p2: any) => {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  };

  // Check for OK sign: Thumb and Index touching
  const thumbIndexDist = dist(thumbTip, indexTip);

  // Thresholds need to be tuned. 0.05 is roughly 5% of the screen width/height
  const isPinch = thumbIndexDist < 0.08;

  // Check if other fingers are extended (simplified: tip is far from wrist)
  // Or check if they are NOT curled.
  // A simple heuristic for extended fingers: Tip is further from wrist than PIP (joint 2)
  // But let's just check if they are "up" relative to the pinch.
  // For simplicity, just checking pinch might be enough for "OK" if we assume context,
  // but we want to avoid False Positives (like just pinching without lifting fingers).

  // Let's use a simpler check: 
  // Middle, Ring, Pinky tips should be far from wrist compared to the pinch?
  // Let's just return OK if pinch is detected for now, and maybe refine if user complains.
  // Actually, standard OK has other fingers up.
  const middleExtended = dist(middleTip, wrist) > 0.2;
  const ringExtended = dist(ringTip, wrist) > 0.2;
  const pinkyExtended = dist(pinkyTip, wrist) > 0.2;

  if (isPinch && middleExtended && ringExtended && pinkyExtended) {
    return 'OK';
  }

  return null;
};

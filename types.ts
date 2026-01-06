export enum GestureType {
  None = 'None',
  Open_Palm = 'Open_Palm',
  Closed_Fist = 'Closed_Fist',
  Victory = 'Victory',
  Pointing_Up = 'Pointing_Up',
  Thumb_Up = 'Thumb_Up',
  Thumb_Down = 'Thumb_Down',
  ILoveYou = 'ILoveYou',
  OK = 'OK'
}

export enum MagicState {
  IDLE = 'IDLE',         // No hand or unknown
  CHARGE = 'CHARGE',     // Open Palm: Particles gather/expand
  CAST = 'CAST',         // Victory: Magic circle appears
  COLLAPSE = 'COLLAPSE'  // Closed Fist: Particles implode
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureResult {
  gesture: GestureType;
  confidence: number;
  landmarks: HandLandmark[]; // 21 points
}

export type ProjectType = 'magic' | 'gamepad' | 'tarot';
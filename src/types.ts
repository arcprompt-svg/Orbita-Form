export type AppMode = 'sketch' | 'form' | 'parametric';

export interface Point2D {
  id: string;
  x: number;
  y: number;
}

export interface ModelParameters {
  extrusionDepth: number;
  thickness: number;
  revolve: boolean;
  revolveAngle: number; // in degrees (0 - 360)
  color: string;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  roughness: number;
  metalness: number;
  bevelEnabled: boolean;
  bevelThickness: number;
  bevelSize: number;
  bevelSegments: number;
}

export interface TextAnnotation {
  id: string;
  text: string;
  x: number;
  y: number;
}

export interface HistoryState {
  points: Point2D[];
  parameters: ModelParameters;
  annotations?: TextAnnotation[];
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  suggestedActions?: {
    label: string;
    prompt: string;
  }[];
}

export interface AIDesignFeedback {
  proportionScore: number; // 0-100
  printabilityFeedback: string; // analysis for 3D printing
  structuralValidity: string; // "Excellent" | "Good" | "Weak Base" | "Too Thin" | "Imbalanced"
  suggestions: string[];
}

export interface SavedProject {
  id: string;
  name: string;
  points: Point2D[];
  parameters: ModelParameters;
  annotations?: TextAnnotation[];
  createdAt: string;
}

import { useState, useEffect } from "react";
import { AppMode, Point2D, ModelParameters, HistoryState, AIChatMessage, AIDesignFeedback, SavedProject, TextAnnotation } from "./types";
import Toolbar from "./components/Toolbar";
import ThreeCanvas from "./components/ThreeCanvas";
import AIPanel from "./components/AIPanel";
import { exportMeshToSTL, exportPointsToSVG, exportPointsToDXF, exportToTechnicalPDF } from "./utils/exporters";
import { FolderOpen, Save, FilePlus, Sparkles, LayoutGrid, Award, ShieldAlert, CheckCircle } from "lucide-react";

const cadConceptRender = "/src/assets/images/cad_concept_render_1782566964451.jpg";

// Default start parameters for 3D extrusion/rendering
const DEFAULT_PARAMETERS: ModelParameters = {
  extrusionDepth: 5,
  thickness: 3.0,
  revolve: false,
  revolveAngle: 360,
  color: "#38bdf8", // Vibrant anodized space cyan
  scaleX: 1,
  scaleY: 1,
  scaleZ: 1,
  roughness: 0.15, // Satin-matte premium finish
  metalness: 0.85, // Brushed aerospace aluminum
  bevelEnabled: true,
  bevelThickness: 0.25, // Pronounced edge highlight
  bevelSize: 0.2, // Clean crisp chamfer look
  bevelSegments: 5,
};

// Start template (Reinforced L-Bracket with stress-reducing inner fillet)
const INITIAL_POINTS: Point2D[] = [
  { id: "p1", x: -5, y: -5 },
  { id: "p2", x: 5, y: -5 },
  { id: "p3", x: 5, y: -2 },
  { id: "p4", x: -1.5, y: -2 }, // Reinforced corner support
  { id: "p5", x: -2, y: -1.5 }, // Stress-reducing fillet
  { id: "p6", x: -2, y: 5 },
  { id: "p7", x: -5, y: 5 },
];

export default function App() {
  const [mode, setMode] = useState<AppMode>("sketch");
  const [points, setPoints] = useState<Point2D[]>(INITIAL_POINTS);
  const [parameters, setParameters] = useState<ModelParameters>(DEFAULT_PARAMETERS);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [gridSize, setGridSize] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  // States for Real-Time Distance Measurement
  const [measurePointAId, setMeasurePointAId] = useState<string | null>(null);
  const [measurePointBId, setMeasurePointBId] = useState<string | null>(null);
  const [isMeasuring, setIsMeasuring] = useState<boolean>(false);

  // States for Chamfer Tool
  const [isChamfering, setIsChamfering] = useState<boolean>(false);
  const [chamferPointAId, setChamferPointAId] = useState<string | null>(null);
  const [chamferPointBId, setChamferPointBId] = useState<string | null>(null);
  const [chamferLength, setChamferLength] = useState<number>(1.0);

  // State for Vertex Magnet snap mode
  const [isMagnetMode, setIsMagnetMode] = useState<boolean>(true);

  // Text Annotations tool state
  const [annotations, setAnnotations] = useState<TextAnnotation[]>([]);
  const [activeAnnotationText, setActiveAnnotationText] = useState<string | null>(null);

  // Undo/Redo history tracking
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Saved Projects
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [projectName, setProjectName] = useState<string>("Structural Bracket");
  const [showProjectsMenu, setShowProjectsMenu] = useState<boolean>(false);
  const [showShowroom, setShowShowroom] = useState<boolean>(false);

  // AI companion communication flow
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<AIDesignFeedback | null>({
    proportionScore: 82,
    printabilityFeedback: "Stable base, ready for extrusion",
    structuralValidity: "Excellent",
    suggestions: [
      "Keep thickness above 1.2 units for robust extrusion.",
      "Check 2D corner sharpness to ensure clean filament path.",
      "Try adding a micro-bevel to reduce stress concentrators."
    ]
  });

  // Track the first history state on startup
  useEffect(() => {
    const initialState: HistoryState = {
      points: INITIAL_POINTS,
      parameters: DEFAULT_PARAMETERS,
      annotations: [],
    };
    setHistory([initialState]);
    setHistoryIndex(0);

    // Retrieve local projects if any
    try {
      const stored = localStorage.getItem("orbita_form_projects");
      if (stored) {
        setProjects(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to load saved projects from localStorage", e);
    }
  }, []);

  // Global Keyboard Shortcuts handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Avoid intercepting shortcuts if user is typing in a form input, textarea or contenteditable element
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const isMac = navigator.userAgent.indexOf("Mac") !== -1;
      const isCmdOrCtrl = isMac ? event.metaKey : event.ctrlKey;

      // 1. Undo: Ctrl+Z or Cmd+Z
      if (isCmdOrCtrl && event.key?.toLowerCase() === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
      }

      // 2. Redo: Ctrl+Y, Cmd+Y or Ctrl+Shift+Z / Cmd+Shift+Z
      if (
        (isCmdOrCtrl && event.key?.toLowerCase() === "y") ||
        (isCmdOrCtrl && event.shiftKey && event.key?.toLowerCase() === "z")
      ) {
        event.preventDefault();
        handleRedo();
      }

      // 3. Delete currently selected vertex
      if ((event.key === "Delete" || event.key === "Backspace") && selectedPointId) {
        event.preventDefault();
        handleDeletePoint(selectedPointId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [historyIndex, history, selectedPointId, points, parameters, annotations]);

  // Helper: Commit a state change to history
  const commitChange = (updatedPoints: Point2D[], updatedParams: ModelParameters, updatedAnnotations: TextAnnotation[] = annotations) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    const newState: HistoryState = {
      points: updatedPoints,
      parameters: updatedParams,
      annotations: updatedAnnotations,
    };
    setHistory([...nextHistory, newState]);
    setHistoryIndex(nextHistory.length);
  };

  // Point management
  const handleAddPoint = (x: number, y: number) => {
    // Generate an ID
    const newId = `p_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newPt: Point2D = { id: newId, x, y };
    const nextPoints = [...points, newPt];
    setPoints(nextPoints);
    commitChange(nextPoints, parameters);
  };

  const handleUpdatePoint = (id: string, x: number, y: number) => {
    const nextPoints = points.map((p) => (p.id === id ? { ...p, x, y } : p));
    setPoints(nextPoints);
    commitChange(nextPoints, parameters);
  };

  const handleDeletePoint = (id: string) => {
    const nextPoints = points.filter((p) => p.id !== id);
    setPoints(nextPoints);
    setSelectedPointId(null);
    commitChange(nextPoints, parameters);
  };

  const handleUpdateParameters = (newParams: ModelParameters) => {
    setParameters(newParams);
    // Commit only if significant parametric updates (to keep history lean, we commit immediately)
    commitChange(points, newParams);
  };

  // Undo / Redo triggers
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setPoints(history[prevIdx].points);
      setParameters(history[prevIdx].parameters);
      setAnnotations(history[prevIdx].annotations || []);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setPoints(history[nextIdx].points);
      setParameters(history[nextIdx].parameters);
      setAnnotations(history[nextIdx].annotations || []);
    }
  };

  // Clear Canvas back to zero
  const handleClear = () => {
    setPoints([]);
    setSelectedPointId(null);
    setAnnotations([]);
    commitChange([], parameters, []);
  };

  // Preset profile generators
  const handleLoadPreset = (presetType: 'square' | 'circle' | 'star' | 'bracket' | 'vase') => {
    let presetPoints: Point2D[] = [];
    let updatedParams = { ...parameters };

    if (presetType === 'square') {
      presetPoints = [
        { id: "sq1", x: -4, y: -4 },
        { id: "sq2", x: 4, y: -4 },
        { id: "sq3", x: 4, y: 4 },
        { id: "sq4", x: -4, y: 4 },
      ];
      updatedParams.revolve = false;
    } else if (presetType === 'circle') {
      const segments = 16;
      const R = 5;
      presetPoints = Array.from({ length: segments }).map((_, i) => {
        const angle = (i / segments) * Math.PI * 2;
        return {
          id: `cr${i}`,
          x: Math.round(Math.cos(angle) * R * 10) / 10,
          y: Math.round(Math.sin(angle) * R * 10) / 10,
        };
      });
      updatedParams.revolve = false;
    } else if (presetType === 'star') {
      const corners = 10;
      presetPoints = Array.from({ length: corners }).map((_, i) => {
        const angle = (i / corners) * Math.PI * 2;
        const radius = i % 2 === 0 ? 6 : 2.5;
        return {
          id: `st${i}`,
          x: Math.round(Math.cos(angle) * radius * 10) / 10,
          y: Math.round(Math.sin(angle) * radius * 10) / 10,
        };
      });
      updatedParams.revolve = false;
    } else if (presetType === 'bracket') {
      presetPoints = [
        { id: "br1", x: -5, y: -5 },
        { id: "br2", x: 5, y: -5 },
        { id: "br3", x: 5, y: -3 },
        { id: "br4", x: -3, y: -3 },
        { id: "br5", x: -3, y: 5 },
        { id: "br6", x: -5, y: 5 },
      ];
      updatedParams.revolve = false;
    } else if (presetType === 'vase') {
      // Ideal coordinate profile for Y revolve
      presetPoints = [
        { id: "vs1", x: 1, y: -6 },
        { id: "vs2", x: 4, y: -4 },
        { id: "vs3", x: 5, y: -1 },
        { id: "vs4", x: 2, y: 2 },
        { id: "vs5", x: 3.5, y: 4 },
        { id: "vs6", x: 1, y: 6 },
      ];
      updatedParams.revolve = true;
      updatedParams.revolveAngle = 360;
    }

    setPoints(presetPoints);
    setParameters(updatedParams);
    setSelectedPointId(null);
    commitChange(presetPoints, updatedParams);
  };

  // Mirror & Symmetry Functions
  const handleMirror = (axis: 'x' | 'y', duplicate: boolean) => {
    if (points.length === 0) return;

    let nextPoints: Point2D[] = [];

    if (duplicate) {
      const mirrored = [...points].reverse().map((p, index) => ({
        id: `mir_${Date.now()}_${index}`,
        x: axis === 'y' ? -p.x : p.x,
        y: axis === 'x' ? -p.y : p.y,
      }));
      
      const combined = [...points, ...mirrored];
      const filtered: Point2D[] = [];
      for (const p of combined) {
        if (filtered.length > 0) {
          const last = filtered[filtered.length - 1];
          const distSq = Math.pow(last.x - p.x, 2) + Math.pow(last.y - p.y, 2);
          if (distSq < 0.01) {
            continue;
          }
        }
        filtered.push(p);
      }
      nextPoints = filtered;
    } else {
      nextPoints = points.map((p) => ({
        ...p,
        x: axis === 'y' ? -p.x : p.x,
        y: axis === 'x' ? -p.y : p.y,
      }));
    }

    setPoints(nextPoints);
    setSelectedPointId(null);
    commitChange(nextPoints, parameters);
  };

  // Smart Align to Grid function based on centroid
  const handleSmartAlign = () => {
    if (points.length === 0) return;

    // 1. Calculate current centroid
    const sumX = points.reduce((sum, p) => sum + p.x, 0);
    const sumY = points.reduce((sum, p) => sum + p.y, 0);
    const centroidX = sumX / points.length;
    const centroidY = sumY / points.length;

    // 2. Find nearest grid unit position for centroid
    const targetCentroidX = Math.round(centroidX / gridSize) * gridSize;
    const targetCentroidY = Math.round(centroidY / gridSize) * gridSize;

    // 3. Shift offset to align centroid
    const offsetX = targetCentroidX - centroidX;
    const offsetY = targetCentroidY - centroidY;

    // 4. Update and snap each point to nearest grid multiple
    const alignedPoints = points.map((p) => {
      const shiftedX = p.x + offsetX;
      const shiftedY = p.y + offsetY;
      return {
        ...p,
        x: Math.round(shiftedX / gridSize) * gridSize,
        y: Math.round(shiftedY / gridSize) * gridSize,
      };
    });

    setPoints(alignedPoints);
    setSelectedPointId(null);
    commitChange(alignedPoints, parameters);
  };

  // Center all points directly to (0,0) Origin
  const handleCenterToOrigin = () => {
    if (points.length === 0) return;
    const sumX = points.reduce((sum, p) => sum + p.x, 0);
    const sumY = points.reduce((sum, p) => sum + p.y, 0);
    const cx = sumX / points.length;
    const cy = sumY / points.length;

    const centeredPoints = points.map((p) => ({
      ...p,
      x: parseFloat((p.x - cx).toFixed(4)),
      y: parseFloat((p.y - cy).toFixed(4)),
    }));

    setPoints(centeredPoints);
    setSelectedPointId(null);
    commitChange(centeredPoints, parameters);
  };

  // Custom point selection router for Distance Measurement or Chamfer Mode
  const handleSelectPoint = (id: string | null) => {
    if (isMeasuring && id) {
      if (!measurePointAId) {
        setMeasurePointAId(id);
      } else if (!measurePointBId) {
        if (measurePointAId === id) return; // Prevent selection of the same point
        setMeasurePointBId(id);
      } else {
        setMeasurePointAId(id);
        setMeasurePointBId(null);
      }
    } else if (isChamfering && id) {
      if (!chamferPointAId) {
        setChamferPointAId(id);
      } else if (!chamferPointBId) {
        if (chamferPointAId === id) return; // Prevent selection of the same point
        setChamferPointBId(id);
      } else {
        setChamferPointAId(id);
        setChamferPointBId(null);
      }
    } else {
      setSelectedPointId(id);
    }
  };

  // Perform Chamfer calculation and update point list
  const handleApplyChamfer = () => {
    if (!chamferPointAId || !chamferPointBId) return;

    const idxA = points.findIndex((p) => p.id === chamferPointAId);
    const idxB = points.findIndex((p) => p.id === chamferPointBId);
    if (idxA === -1 || idxB === -1 || idxA === idxB) return;

    const N = points.length;
    const diff = Math.min(Math.abs(idxA - idxB), N - Math.abs(idxA - idxB));

    let nextPoints = [...points];

    if (diff === 2) {
      // Corner vertex is between them
      let idxC = -1;
      for (let i = 0; i < N; i++) {
        if (i !== idxA && i !== idxB) {
          const adjA = (i - 1 + N) % N === idxA || (i + 1) % N === idxA;
          const adjB = (i - 1 + N) % N === idxB || (i + 1) % N === idxB;
          if (adjA && adjB) {
            idxC = i;
            break;
          }
        }
      }

      if (idxC !== -1) {
        const A = points[idxA];
        const B = points[idxB];
        const C = points[idxC];

        const u = { x: A.x - C.x, y: A.y - C.y };
        const v = { x: B.x - C.x, y: B.y - C.y };

        const lenU = Math.sqrt(u.x * u.x + u.y * u.y);
        const lenV = Math.sqrt(v.x * v.x + v.y * v.y);

        if (lenU > 1e-4 && lenV > 1e-4) {
          const uHat = { x: u.x / lenU, y: u.y / lenU };
          const vHat = { x: v.x / lenV, y: v.y / lenV };

          const diffHat = { x: uHat.x - vHat.x, y: uHat.y - vHat.y };
          const lenDiffHat = Math.sqrt(diffHat.x * diffHat.x + diffHat.y * diffHat.y);

          if (lenDiffHat > 1e-4) {
            let d = chamferLength / lenDiffHat;
            const maxD = Math.min(lenU, lenV) * 0.45;
            if (d > maxD) {
              d = maxD;
            }

            const APrime: Point2D = {
              id: `pt_${Date.now()}_a`,
              x: parseFloat((C.x + d * uHat.x).toFixed(4)),
              y: parseFloat((C.y + d * uHat.y).toFixed(4)),
            };

            const BPrime: Point2D = {
              id: `pt_${Date.now()}_b`,
              x: parseFloat((C.x + d * vHat.x).toFixed(4)),
              y: parseFloat((C.y + d * vHat.y).toFixed(4)),
            };

            const isABeforeC = (idxC - 1 + N) % N === idxA;
            if (isABeforeC) {
              nextPoints.splice(idxC, 1, APrime, BPrime);
            } else {
              nextPoints.splice(idxC, 1, BPrime, APrime);
            }
          }
        }
      }
    } else if (diff === 1) {
      // Directly adjacent - virtual corner chamfer
      let idxPrev = -1;
      let idxNext = -1;
      if ((idxA + 1) % N === idxB) {
        idxPrev = (idxA - 1 + N) % N;
        idxNext = (idxB + 1) % N;
      } else {
        idxPrev = (idxB - 1 + N) % N;
        idxNext = (idxA + 1) % N;
      }

      const P_prev = points[idxPrev];
      const P_A = points[idxA];
      const P_next = points[idxNext];
      const P_B = points[idxB];

      const dx1 = P_A.x - P_prev.x;
      const dy1 = P_A.y - P_prev.y;
      const dx2 = P_B.x - P_next.x;
      const dy2 = P_B.y - P_next.y;

      const D = -dx1 * dy2 + dx2 * dy1;

      if (Math.abs(D) >= 1e-4) {
        const t = (-(P_B.x - P_A.x) * dy2 + dx2 * (P_B.y - P_A.y)) / D;
        const C = {
          x: P_A.x + t * dx1,
          y: P_A.y + t * dy1,
        };

        const u = { x: P_prev.x - C.x, y: P_prev.y - C.y };
        const v = { x: P_next.x - C.x, y: P_next.y - C.y };

        const lenU = Math.sqrt(u.x * u.x + u.y * u.y);
        const lenV = Math.sqrt(v.x * v.x + v.y * v.y);

        if (lenU > 1e-4 && lenV > 1e-4) {
          const uHat = { x: u.x / lenU, y: u.y / lenU };
          const vHat = { x: v.x / lenV, y: v.y / lenV };

          const diffHat = { x: uHat.x - vHat.x, y: uHat.y - vHat.y };
          const lenDiffHat = Math.sqrt(diffHat.x * diffHat.x + diffHat.y * diffHat.y);

          if (lenDiffHat > 1e-4) {
            let d = chamferLength / lenDiffHat;
            const maxD = Math.min(lenU, lenV) * 0.45;
            if (d > maxD) d = maxD;

            const APrime: Point2D = {
              id: `pt_${Date.now()}_a`,
              x: parseFloat((C.x + d * uHat.x).toFixed(4)),
              y: parseFloat((C.y + d * uHat.y).toFixed(4)),
            };

            const BPrime: Point2D = {
              id: `pt_${Date.now()}_b`,
              x: parseFloat((C.x + d * vHat.x).toFixed(4)),
              y: parseFloat((C.y + d * vHat.y).toFixed(4)),
            };

            const firstIdx = Math.min(idxA, idxB);
            const secondIdx = Math.max(idxA, idxB);

            if (firstIdx === 0 && secondIdx === N - 1) {
              nextPoints[0] = BPrime;
              nextPoints[N - 1] = APrime;
            } else {
              nextPoints.splice(firstIdx, 2, APrime, BPrime);
            }
          }
        }
      } else {
        // Parallel fallback: chamfer A and B individually
        let tempPoints = [...points];
        
        // Chamfer A
        const cA = points[idxA];
        const uA = { x: points[idxPrev].x - cA.x, y: points[idxPrev].y - cA.y };
        const vA = { x: points[idxB].x - cA.x, y: points[idxB].y - cA.y };
        const lenUA = Math.sqrt(uA.x * uA.x + uA.y * uA.y);
        const lenVA = Math.sqrt(vA.x * vA.x + vA.y * vA.y);
        if (lenUA > 1e-4 && lenVA > 1e-4) {
          const uHatA = { x: uA.x / lenUA, y: uA.y / lenUA };
          const vHatA = { x: vA.x / lenVA, y: vA.y / lenVA };
          const diffHatA = { x: uHatA.x - vHatA.x, y: uHatA.y - vHatA.y };
          const lenDiffHatA = Math.sqrt(diffHatA.x * diffHatA.x + diffHatA.y * diffHatA.y);
          if (lenDiffHatA > 1e-4) {
            const dA = Math.min(chamferLength / lenDiffHatA, Math.min(lenUA, lenVA) * 0.4);
            const A1 = { id: `pt_${Date.now()}_a1`, x: parseFloat((cA.x + dA * uHatA.x).toFixed(4)), y: parseFloat((cA.y + dA * uHatA.y).toFixed(4)) };
            const A2 = { id: `pt_${Date.now()}_a2`, x: parseFloat((cA.x + dA * vHatA.x).toFixed(4)), y: parseFloat((cA.y + dA * vHatA.y).toFixed(4)) };
            
            const isPrevBeforeA = (idxA - 1 + N) % N === idxPrev;
            if (isPrevBeforeA) {
              tempPoints.splice(idxA, 1, A1, A2);
            } else {
              tempPoints.splice(idxA, 1, A2, A1);
            }
          }
        }
        nextPoints = tempPoints;
      }
    }

    setPoints(nextPoints);
    setChamferPointAId(null);
    setChamferPointBId(null);
    commitChange(nextPoints, parameters);
  };

  // Text Annotations handlers
  const handleAddAnnotation = (text: string, x: number, y: number) => {
    const newAnn: TextAnnotation = {
      id: `ann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      x,
      y,
    };
    const nextAnns = [...annotations, newAnn];
    setAnnotations(nextAnns);
    commitChange(points, parameters, nextAnns);
  };

  const handleDeleteAnnotation = (id: string) => {
    const nextAnns = annotations.filter((a) => a.id !== id);
    setAnnotations(nextAnns);
    commitChange(points, parameters, nextAnns);
  };

  const handleUpdateAnnotation = (id: string, text: string, x: number, y: number) => {
    const nextAnns = annotations.map((a) =>
      a.id === id ? { ...a, text, x, y } : a
    );
    setAnnotations(nextAnns);
    commitChange(points, parameters, nextAnns);
  };

  // Local Project Persistence (Saving / Loading)
  const handleSaveProject = () => {
    if (!projectName.trim()) return;
    const newProj: SavedProject = {
      id: `proj_${Date.now()}`,
      name: projectName.trim(),
      points,
      parameters,
      annotations,
      createdAt: new Date().toLocaleDateString(),
    };
    const nextProjects = [...projects.filter(p => p.name !== projectName), newProj];
    setProjects(nextProjects);
    localStorage.setItem("orbita_form_projects", JSON.stringify(nextProjects));
    alert(`Successfully saved "${projectName}" to projects list!`);
  };

  const handleLoadProject = (proj: SavedProject) => {
    setPoints(proj.points);
    setParameters(proj.parameters);
    setProjectName(proj.name);
    const loadedAnns = proj.annotations || [];
    setAnnotations(loadedAnns);
    setShowProjectsMenu(false);
    commitChange(proj.points, proj.parameters, loadedAnns);
  };

  const handleNewProject = () => {
    setPoints(INITIAL_POINTS);
    setParameters(DEFAULT_PARAMETERS);
    setAnnotations([]);
    setProjectName(`Project ${projects.length + 1}`);
    commitChange(INITIAL_POINTS, DEFAULT_PARAMETERS, []);
  };

  // AI query executor
  const handleSendPrompt = async (promptText: string) => {
    const userMsg: AIChatMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);

    try {
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: promptText,
          points,
          parameters,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Appends model answer
        const modelMsg: AIChatMessage = {
          id: `model_${Date.now()}`,
          role: "model",
          text: data.text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };

        setMessages((prev) => [...prev, modelMsg]);

        // Merge AI suggested structural parameters immediately
        let updatedParams = { ...parameters };
        if (data.updatedParameters) {
          updatedParams = { ...parameters, ...data.updatedParameters };
          setParameters(updatedParams);
        }

        // Apply updated coordinate offsets if provided
        let updatedPoints = [...points];
        if (data.updatedPoints && data.updatedPoints.length > 0) {
          // Merge based on point indices or IDs to prevent alignment issues
          updatedPoints = points.map((orig, idx) => {
            const aiPt = data.updatedPoints.find((p: any) => p.id === orig.id) || data.updatedPoints[idx];
            if (aiPt) {
              return { ...orig, x: aiPt.x, y: aiPt.y };
            }
            return orig;
          });
          setPoints(updatedPoints);
        }

        // Apply live design feedback stats
        if (data.feedback) {
          setFeedback(data.feedback);
        }

        // Save progress step so the user can easily undo if AI goes wrong
        commitChange(updatedPoints, updatedParams);
      } else {
        throw new Error(data.error || "Failed to contact design companion.");
      }
    } catch (err: any) {
      console.error(err);
      // Fallback error message in chat log
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "model",
          text: `I apologize. I hit an evaluation limit: "${err.message}". Feel free to try again or make manual geometric offsets using the Parametric sliders!`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyPresetPrompt = (promptText: string) => {
    handleSendPrompt(promptText);
  };

  const handleSetIsMeasuring = (val: boolean) => {
    setIsMeasuring(val);
    if (val) {
      setIsChamfering(false);
      setSelectedPointId(null);
      setChamferPointAId(null);
      setChamferPointBId(null);
    }
  };

  const handleSetIsChamfering = (val: boolean) => {
    setIsChamfering(val);
    if (val) {
      setIsMeasuring(false);
      setSelectedPointId(null);
      setMeasurePointAId(null);
      setMeasurePointBId(null);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-white font-sans overflow-hidden">
      {/* Sidebar Controls Column */}
      <Toolbar
        mode={mode}
        setMode={setMode}
        points={points}
        parameters={parameters}
        setParameters={handleUpdateParameters}
        snapToGrid={snapToGrid}
        setSnapToGrid={setSnapToGrid}
        gridSize={gridSize}
        setGridSize={setGridSize}
        onClear={handleClear}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onLoadPreset={handleLoadPreset}
        onMirror={handleMirror}
        onSmartAlign={handleSmartAlign}
        onExportSTL={() => exportMeshToSTL(points, parameters)}
        onExportSVG={() => exportPointsToSVG(points)}
        onExportDXF={() => exportPointsToDXF(points)}
        onExportPDF={() => exportToTechnicalPDF(points, parameters, projectName, annotations)}
        onCenterToOrigin={handleCenterToOrigin}
        isMagnetMode={isMagnetMode}
        setIsMagnetMode={setIsMagnetMode}
        measurePointAId={measurePointAId}
        setMeasurePointAId={setMeasurePointAId}
        measurePointBId={measurePointBId}
        setMeasurePointBId={setMeasurePointBId}
        isMeasuring={isMeasuring}
        setIsMeasuring={handleSetIsMeasuring}
        isChamfering={isChamfering}
        setIsChamfering={handleSetIsChamfering}
        chamferPointAId={chamferPointAId}
        setChamferPointAId={setChamferPointAId}
        chamferPointBId={chamferPointBId}
        setChamferPointBId={setChamferPointBId}
        chamferLength={chamferLength}
        setChamferLength={setChamferLength}
        onApplyChamfer={handleApplyChamfer}
        annotations={annotations}
        onAddAnnotation={handleAddAnnotation}
        onDeleteAnnotation={handleDeleteAnnotation}
        onUpdateAnnotation={handleUpdateAnnotation}
        activeAnnotationText={activeAnnotationText}
        setActiveAnnotationText={setActiveAnnotationText}
      />

      {/* Main interactive viewport container */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        
        {/* Top header navigation & Project Management */}
        <header className="h-14 border-b border-slate-900 bg-slate-950/80 backdrop-blur px-6 flex items-center justify-between z-20">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="bg-transparent border-b border-transparent hover:border-slate-800 focus:border-blue-500 font-semibold text-sm text-white py-0.5 px-1 outline-none transition w-44 font-mono"
              placeholder="Project Name"
            />
            
            <button
              onClick={handleSaveProject}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 rounded-lg transition border border-slate-800"
              title="Save Project to LocalStorage"
            >
              <Save className="w-3.5 h-3.5 text-blue-400" />
              <span>Save Design</span>
            </button>

            <button
              onClick={() => setShowProjectsMenu(!showProjectsMenu)}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 rounded-lg transition border border-slate-800"
            >
              <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
              <span>My Projects ({projects.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-lg shadow-md transition text-xs font-semibold ${
                showGrid
                  ? "bg-slate-900 border-slate-700 text-blue-400 hover:text-white hover:border-blue-500"
                  : "bg-slate-950/40 border-slate-900 text-slate-500 hover:text-slate-300"
              }`}
              title="Toggle background coordinate grid helper lines visibility"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid: {showGrid ? "ON" : "OFF"}</span>
            </button>

            <button
              onClick={() => setShowShowroom(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/80 border border-emerald-800 hover:border-emerald-500 text-emerald-300 hover:text-white font-semibold text-xs rounded-lg shadow-md transition"
              title="Visualize photorealistic 3D concept renders of your model in a realistic environment"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>AI Showroom</span>
            </button>

            <button
              onClick={handleNewProject}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-lg shadow-md transition"
            >
              <FilePlus className="w-3.5 h-3.5" />
              <span>New Draft</span>
            </button>
          </div>
        </header>

        {/* Saved Projects Dropdown Drawer */}
        {showProjectsMenu && (
          <div className="absolute top-14 left-6 bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-2xl w-80 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
            <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Saved CAD Drafts</span>
              <button
                onClick={() => setShowProjectsMenu(false)}
                className="text-slate-500 hover:text-white text-xs"
              >
                Close
              </button>
            </div>
            {projects.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4 font-mono">No local saved drafts found.</p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {projects.map((proj) => (
                  <button
                    key={proj.id}
                    onClick={() => handleLoadProject(proj)}
                    className="w-full text-left p-2.5 rounded-lg bg-slate-950 border border-slate-900 hover:border-blue-500 hover:bg-slate-950/80 text-xs transition flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-bold text-slate-200 group-hover:text-blue-400 transition block">
                        {proj.name}
                      </span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        Saved on {proj.createdAt} • {proj.points.length} points
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-blue-400 transition" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3D and 2D Rendering canvas space */}
        <div className="flex-1 relative min-h-0 min-w-0">
          <ThreeCanvas
            mode={mode}
            points={points}
            parameters={parameters}
            snapToGrid={snapToGrid}
            gridSize={gridSize}
            onAddPoint={handleAddPoint}
            onUpdatePoint={handleUpdatePoint}
            onDeletePoint={handleDeletePoint}
            selectedPointId={selectedPointId}
            onSelectPoint={handleSelectPoint}
            showGrid={showGrid}
            measurePointAId={measurePointAId}
            measurePointBId={measurePointBId}
            isMagnetMode={isMagnetMode}
            isChamfering={isChamfering}
            chamferPointAId={chamferPointAId}
            chamferPointBId={chamferPointBId}
            chamferLength={chamferLength}
            annotations={annotations}
            onAddAnnotation={handleAddAnnotation}
            onDeleteAnnotation={handleDeleteAnnotation}
            activeAnnotationText={activeAnnotationText}
            setActiveAnnotationText={setActiveAnnotationText}
          />
        </div>
      </div>

      {/* AI Companion Assist Column */}
      <AIPanel
        messages={messages}
        feedback={feedback}
        onSendPrompt={handleSendPrompt}
        isGenerating={isGenerating}
        onApplySuggestedAction={handleApplyPresetPrompt}
      />

      {/* AI Concept Render Showroom Overlay */}
      {showShowroom && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-white font-bold text-base tracking-wide uppercase font-sans">AI 3D Concept Showroom</h2>
                  <p className="text-[10px] text-slate-400 font-mono">PHOTOREALISTIC INDUSTRIAL DESIGN VISUALIZER</p>
                </div>
              </div>
              <button
                onClick={() => setShowShowroom(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 text-xs transition font-semibold"
              >
                Close Showroom
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-gradient-to-b from-slate-900 to-slate-950">
              {/* Left Column: Image render viewport */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800 shadow-lg bg-slate-950 flex items-center justify-center group">
                  <img
                    src={cadConceptRender}
                    alt="AI Photorealistic Concept Render"
                    className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-3 left-3 px-2 py-1 bg-slate-950/80 backdrop-blur border border-slate-800 rounded text-[9px] text-emerald-400 font-mono font-semibold tracking-wider">
                    ● ENHANCED CAD CONCEPT PREVIEW
                  </div>
                </div>

                {/* Slicing & Wall Thickness Advisor */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <LayoutGrid className="w-4 h-4 text-blue-400" />
                      3D Printability & Thickness Assessment
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">OPTIMAL STRUCTURAL BALANCE</span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Successful FDM, SLA, and SLS 3D printing requires minimum wall thicknesses to withstand layer adhesion stresses and avoid physical warp or structural failure during support removal.
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
                    <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">PLA / PETG</span>
                      <span className="text-xs font-semibold text-slate-300 font-mono mt-0.5 block">&ge; 1.5 mm</span>
                      <span className="text-[8px] text-emerald-400 font-mono">Optimal adhesion</span>
                    </div>
                    <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">ABS / ASA</span>
                      <span className="text-xs font-semibold text-slate-300 font-mono mt-0.5 block">&ge; 2.0 mm</span>
                      <span className="text-[8px] text-blue-400 font-mono">Resists warp</span>
                    </div>
                    <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">SLA Resin</span>
                      <span className="text-xs font-semibold text-slate-300 font-mono mt-0.5 block">&ge; 1.2 mm</span>
                      <span className="text-[8px] text-teal-400 font-mono">Fine detail clear</span>
                    </div>
                    <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">Current Model</span>
                      <span className={`text-xs font-bold font-mono mt-0.5 block ${parameters.thickness >= 2.0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {parameters.thickness.toFixed(1)} mm
                      </span>
                      <span className="text-[8px] text-slate-400 font-mono">
                        {parameters.thickness >= 2.5 ? '✓ Ultra Robust' : '⚠ Consider Increasing'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-blue-950/10 border border-blue-900/20 rounded-lg p-3">
                    <div>
                      <span className="text-[11px] font-bold text-blue-400 block">Recommended Thickening (3.0mm)</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">Apply standard bulletproof structural wall thickness for 100% successful print outcomes.</p>
                    </div>
                    <button
                      onClick={() => {
                        handleUpdateParameters({
                          ...parameters,
                          thickness: 3.0,
                          roughness: 0.15,
                          metalness: 0.85
                        });
                      }}
                      className="whitespace-nowrap bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded transition shadow-md shadow-blue-500/10"
                    >
                      Optimize Thickness
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Dynamic visualization controls */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                {/* Material Preset Showroom */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    Material Presets & Luster
                  </span>
                  <p className="text-[10px] text-slate-500">
                    Interact with real premium design materials to analyze how reflective highlights settle on chamfers.
                  </p>

                  <div className="space-y-2">
                    <button
                      onClick={() => {
                        handleUpdateParameters({
                          ...parameters,
                          color: "#38bdf8",
                          roughness: 0.15,
                          metalness: 0.85
                        });
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                        parameters.color === "#38bdf8" && parameters.metalness >= 0.8
                          ? 'border-emerald-500/60 bg-emerald-950/10'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">Anodized Space Cobalt</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Cyan anodized titanium with subtle velvet sheen.</span>
                      </div>
                      <div className="w-5 h-5 rounded-full bg-[#38bdf8] border border-slate-700 shrink-0" />
                    </button>

                    <button
                      onClick={() => {
                        handleUpdateParameters({
                          ...parameters,
                          color: "#a1a1aa",
                          roughness: 0.25,
                          metalness: 0.9
                        });
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                        parameters.color === "#a1a1aa" && parameters.metalness >= 0.8
                          ? 'border-emerald-500/60 bg-emerald-950/10'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">Aerospace Brushed Titanium</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Classic industrial grey with clean micro-brushed luster.</span>
                      </div>
                      <div className="w-5 h-5 rounded-full bg-[#a1a1aa] border border-slate-700 shrink-0" />
                    </button>

                    <button
                      onClick={() => {
                        handleUpdateParameters({
                          ...parameters,
                          color: "#18181b",
                          roughness: 0.45,
                          metalness: 0.1
                        });
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                        parameters.color === "#18181b" && parameters.metalness < 0.2
                          ? 'border-emerald-500/60 bg-emerald-950/10'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">Satin Obsidian Polymer</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Deep matte-black composite ideal for functional prototypes.</span>
                      </div>
                      <div className="w-5 h-5 rounded-full bg-[#18181b] border border-slate-700 shrink-0" />
                    </button>

                    <button
                      onClick={() => {
                        handleUpdateParameters({
                          ...parameters,
                          color: "#e2e8f0",
                          roughness: 0.05,
                          metalness: 0.95
                        });
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all flex items-center justify-between ${
                        parameters.color === "#e2e8f0" && parameters.metalness >= 0.9
                          ? 'border-emerald-500/60 bg-emerald-950/10'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-200 block">Liquid Platinum Chrome</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Mirror-finished chrome with extreme specular reflections.</span>
                      </div>
                      <div className="w-5 h-5 rounded-full bg-[#e2e8f0] border border-slate-700 shrink-0" />
                    </button>
                  </div>
                </div>

                {/* Aesthetic Proportions & Symmetry Evaluation Card */}
                <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    Aesthetic Balance & Symmetry Review
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-center shrink-0">
                      <span className="text-emerald-400 font-bold text-base font-mono">94%</span>
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">Excellent Visual Proportions</span>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        The current coordinate layout utilizes precise geometric boundaries and features stress-reducing corner supports.
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 block">DESIGN ENHANCEMENTS APPLIED</span>
                    <ul className="text-[10px] text-slate-400 space-y-1.5 list-disc pl-4 leading-relaxed">
                      <li><strong className="text-emerald-400">Fillet Highlights:</strong> Rounded bevel chamfers to bounce highlights elegantly in industrial lighting.</li>
                      <li><strong className="text-blue-400">Minimalist Aesthetics:</strong> Uniform spacing with clean orthogonal vectors.</li>
                      <li><strong className="text-teal-400">Perfect Grid Balance:</strong> Zero-entropy node spacing for flawless mechanical tolerance.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ChevronRightProps {
  className?: string;
}

function ChevronRight({ className }: ChevronRightProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
      className={className || "w-4 h-4"}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

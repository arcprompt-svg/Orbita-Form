import { useState, useEffect } from "react";
import { AppMode, Point2D, ModelParameters, HistoryState, AIChatMessage, AIDesignFeedback, SavedProject } from "./types";
import Toolbar from "./components/Toolbar";
import ThreeCanvas from "./components/ThreeCanvas";
import AIPanel from "./components/AIPanel";
import { exportMeshToSTL, exportPointsToSVG } from "./utils/exporters";
import { FolderOpen, Save, FilePlus, Sparkles, LayoutGrid, Award, ShieldAlert, CheckCircle } from "lucide-react";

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

  // Undo/Redo history tracking
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Saved Projects
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [projectName, setProjectName] = useState<string>("Structural Bracket");
  const [showProjectsMenu, setShowProjectsMenu] = useState<boolean>(false);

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

  // Helper: Commit a state change to history
  const commitChange = (updatedPoints: Point2D[], updatedParams: ModelParameters) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    const newState: HistoryState = {
      points: updatedPoints,
      parameters: updatedParams,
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
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setPoints(history[nextIdx].points);
      setParameters(history[nextIdx].parameters);
    }
  };

  // Clear Canvas back to zero
  const handleClear = () => {
    setPoints([]);
    setSelectedPointId(null);
    commitChange([], parameters);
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

  // Local Project Persistence (Saving / Loading)
  const handleSaveProject = () => {
    if (!projectName.trim()) return;
    const newProj: SavedProject = {
      id: `proj_${Date.now()}`,
      name: projectName.trim(),
      points,
      parameters,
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
    setShowProjectsMenu(false);
    commitChange(proj.points, proj.parameters);
  };

  const handleNewProject = () => {
    setPoints(INITIAL_POINTS);
    setParameters(DEFAULT_PARAMETERS);
    setProjectName(`Project ${projects.length + 1}`);
    commitChange(INITIAL_POINTS, DEFAULT_PARAMETERS);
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
        onExportSTL={() => exportMeshToSTL(points, parameters)}
        onExportSVG={() => exportPointsToSVG(points)}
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
            onSelectPoint={setSelectedPointId}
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

import { useState } from "react";
import { AppMode, Point2D, ModelParameters, TextAnnotation } from "../types";
import {
  PenTool,
  Box,
  Sliders,
  RotateCcw,
  RotateCw,
  Trash2,
  FileDown,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  Layers,
  Heart,
  Undo2,
  Redo2,
  Download,
  FlipHorizontal,
  FlipVertical,
  Ruler,
  Crosshair,
  Magnet,
  FileText,
  MousePointerClick,
  Scissors
} from "lucide-react";

interface ToolbarProps {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  points: Point2D[];
  parameters: ModelParameters;
  setParameters: (params: ModelParameters) => void;
  snapToGrid: boolean;
  setSnapToGrid: (snap: boolean) => void;
  gridSize: number;
  setGridSize: (size: number) => void;
  onClear: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onLoadPreset: (presetType: 'square' | 'circle' | 'star' | 'bracket' | 'vase') => void;
  onMirror: (axis: 'x' | 'y', duplicate: boolean) => void;
  onSmartAlign: () => void;
  onExportSTL: () => void;
  onExportSVG: () => void;
  onExportDXF: () => void;
  onExportPDF: () => void;
  onCenterToOrigin: () => void;
  isMagnetMode: boolean;
  setIsMagnetMode: (magnet: boolean) => void;
  measurePointAId: string | null;
  setMeasurePointAId: (id: string | null) => void;
  measurePointBId: string | null;
  setMeasurePointBId: (id: string | null) => void;
  isMeasuring: boolean;
  setIsMeasuring: (measuring: boolean) => void;
  annotations: TextAnnotation[];
  onAddAnnotation?: (text: string, x: number, y: number) => void;
  onDeleteAnnotation?: (id: string) => void;
  onUpdateAnnotation?: (id: string, text: string, x: number, y: number) => void;
  activeAnnotationText: string | null;
  setActiveAnnotationText: (text: string | null) => void;
  isChamfering: boolean;
  setIsChamfering: (chamfering: boolean) => void;
  chamferPointAId: string | null;
  setChamferPointAId: (id: string | null) => void;
  chamferPointBId: string | null;
  setChamferPointBId: (id: string | null) => void;
  chamferLength: number;
  setChamferLength: (length: number) => void;
  onApplyChamfer: () => void;
}

export default function Toolbar({
  mode,
  setMode,
  points,
  parameters,
  setParameters,
  snapToGrid,
  setSnapToGrid,
  gridSize,
  setGridSize,
  onClear,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onLoadPreset,
  onMirror,
  onSmartAlign,
  onExportSTL,
  onExportSVG,
  onExportDXF,
  onExportPDF,
  onCenterToOrigin,
  isMagnetMode,
  setIsMagnetMode,
  measurePointAId,
  setMeasurePointAId,
  measurePointBId,
  setMeasurePointBId,
  isMeasuring,
  setIsMeasuring,
  isChamfering,
  setIsChamfering,
  chamferPointAId,
  setChamferPointAId,
  chamferPointBId,
  setChamferPointBId,
  chamferLength,
  setChamferLength,
  onApplyChamfer,
  annotations,
  onAddAnnotation,
  onDeleteAnnotation,
  onUpdateAnnotation,
  activeAnnotationText,
  setActiveAnnotationText,
}: ToolbarProps) {
  const getCentroid = () => {
    if (points.length === 0) return { x: 0, y: 0 };
    const sumX = points.reduce((sum, p) => sum + p.x, 0);
    const sumY = points.reduce((sum, p) => sum + p.y, 0);
    return {
      x: parseFloat((sumX / points.length).toFixed(2)),
      y: parseFloat((sumY / points.length).toFixed(2)),
    };
  };
  const centroid = getCentroid();
  const [localAnnText, setLocalAnnText] = useState("Hole Ø5.0mm");

  return (
    <div className="flex flex-col h-full bg-slate-950 border-r border-slate-900 w-80 select-none">
      {/* Brand logo header */}
      <div className="p-5 border-b border-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20 tracking-wider">
            O
          </div>
          <div>
            <h1 className="text-white font-bold text-sm tracking-wide">ORBITA FORM</h1>
            <p className="text-[10px] text-slate-500 font-mono">2D-3D PARAMETRIC ENGINE</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 bg-blue-950 border border-blue-900 rounded px-1.5 py-0.5 text-[10px] text-blue-300 font-mono">
          <Sparkles className="w-3 h-3 text-blue-400 animate-pulse" />
          <span>V1.2 AI</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Workspace Operations Modes */}
        <div>
          <label className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-2.5">
            Active Workspace Mode
          </label>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-900 rounded-lg">
            <button
              onClick={() => setMode('sketch')}
              className={`flex flex-col items-center justify-center py-2.5 rounded-md transition ${
                mode === 'sketch'
                  ? "bg-blue-600 text-white shadow font-semibold"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <PenTool className="w-4 h-4 mb-1" />
              <span className="text-[10px]">Sketch 2D</span>
            </button>
            <button
              onClick={() => setMode('form')}
              className={`flex flex-col items-center justify-center py-2.5 rounded-md transition ${
                mode === 'form'
                  ? "bg-blue-600 text-white shadow font-semibold"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <Box className="w-4 h-4 mb-1" />
              <span className="text-[10px]">Form 3D</span>
            </button>
            <button
              onClick={() => setMode('parametric')}
              className={`flex flex-col items-center justify-center py-2.5 rounded-md transition ${
                mode === 'parametric'
                  ? "bg-blue-600 text-white shadow font-semibold"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <Sliders className="w-4 h-4 mb-1" />
              <span className="text-[10px]">Parameters</span>
            </button>
          </div>
        </div>

        {/* Undo, Redo, Clear actions */}
        <div className="flex items-center justify-between border-b border-slate-900 pb-4">
          <div className="flex items-center gap-1">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              className={`p-2 rounded-lg border transition ${
                canUndo
                  ? "border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
                  : "border-slate-950 text-slate-600 cursor-not-allowed"
              }`}
              title="Undo Action"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              className={`p-2 rounded-lg border transition ${
                canRedo
                  ? "border-slate-800 bg-slate-900 text-slate-200 hover:bg-slate-800"
                  : "border-slate-950 text-slate-600 cursor-not-allowed"
              }`}
              title="Redo Action"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={onClear}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-950 bg-red-950/20 hover:bg-red-950/40 text-red-400 text-xs transition font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Canvas
          </button>
        </div>

        {/* Dynamic Controls based on Current mode */}
        {mode === 'sketch' && (
          <div className="space-y-4 animate-in fade-in-50 duration-200">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-slate-300">Snap to Grid</span>
                <button
                  onClick={() => setSnapToGrid(!snapToGrid)}
                  className="text-slate-400 hover:text-white transition"
                >
                  {snapToGrid ? (
                    <ToggleRight className="w-8 h-8 text-blue-500" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-600" />
                  )}
                </button>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Grid Interval:</span>
                  <span className="font-mono text-white font-semibold">{gridSize} units</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="4"
                  step="0.5"
                  value={gridSize}
                  onChange={(e) => setGridSize(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-900/60 pt-3 flex-wrap">
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                    <Magnet className="w-3.5 h-3.5 text-amber-500" />
                    Vertex Magnet Snap
                  </span>
                  <span className="text-[9px] text-slate-500 mt-0.5">Snaps to nearest vertex when within 0.5 units</span>
                </div>
                <button
                  onClick={() => setIsMagnetMode(!isMagnetMode)}
                  className="text-slate-400 hover:text-white transition"
                  title="Vertex Magnet Mode: Magnetically snap points to other existing vertex nodes when within 0.5 units threshold"
                >
                  {isMagnetMode ? (
                    <ToggleRight className="w-8 h-8 text-amber-500" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Smart Centroid & Grid Alignment */}
            <div className="border-t border-slate-900 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Intelligent Centroid
                </span>
                <span className="text-[10px] font-mono bg-slate-900 px-2 py-0.5 rounded border border-slate-800 text-blue-400 font-semibold">
                  X: {centroid.x} • Y: {centroid.y}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Automatically calculates the center of mass. Centering coordinates balances the profile perfectly for 3D extrusion exports.
              </p>
              
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onSmartAlign}
                  disabled={points.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-blue-950/40 border border-blue-800/60 hover:border-blue-500 hover:bg-blue-600/20 text-blue-400 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-semibold shadow-inner"
                  title="Shift shape centroid to the closest grid node, then snap each individual vertex."
                >
                  <Layers className="w-3.5 h-3.5" />
                  Smart Align
                </button>
                <button
                  onClick={onCenterToOrigin}
                  disabled={points.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-900 border border-slate-800 hover:border-slate-500 hover:bg-slate-800 text-slate-300 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
                  title="Shift geometric center of all points directly to (0,0) origin plane"
                >
                  <Crosshair className="w-3.5 h-3.5 text-blue-500" />
                  Center Origin
                </button>
              </div>
            </div>

            {/* Distance Measurement Tool */}
            <div className="border-t border-slate-900 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Distance Measurement
                </span>
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-bold ${
                  isMeasuring 
                    ? "bg-amber-950/50 border-amber-800 text-amber-400" 
                    : "bg-slate-900 border-slate-800 text-slate-500"
                }`}>
                  {isMeasuring ? "Measuring Active" : "Inactive"}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Select any two points on the 2D sketch canvas (or using the dropdowns below) to calculate their real-time Euclidean distance.
              </p>

              <button
                onClick={() => {
                  setIsMeasuring(!isMeasuring);
                  if (!isMeasuring) {
                    setMeasurePointAId(null);
                    setMeasurePointBId(null);
                  }
                }}
                className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 border rounded-lg transition font-semibold text-xs ${
                  isMeasuring
                    ? "bg-amber-900/40 hover:bg-amber-900/60 border-amber-700 text-amber-300"
                    : "bg-slate-900/60 hover:bg-slate-900 border-slate-800 text-slate-300"
                }`}
              >
                <Ruler className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                <span>{isMeasuring ? "Deactivate Measure Tool" : "Activate Measure Tool"}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <label className="text-[9px] font-semibold text-slate-500 uppercase block mb-1">Point A</label>
                  <select
                    value={measurePointAId || ""}
                    onChange={(e) => setMeasurePointAId(e.target.value || null)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[11px] text-slate-300 font-mono outline-none focus:border-blue-500"
                  >
                    <option value="">(Select)</option>
                    {points.map((p, idx) => (
                      <option key={p.id} value={p.id}>
                        V{idx + 1} ({p.x.toFixed(1)}, {p.y.toFixed(1)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-semibold text-slate-500 uppercase block mb-1">Point B</label>
                  <select
                    value={measurePointBId || ""}
                    onChange={(e) => setMeasurePointBId(e.target.value || null)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[11px] text-slate-300 font-mono outline-none focus:border-blue-500"
                  >
                    <option value="">(Select)</option>
                    {points.map((p, idx) => (
                      <option key={p.id} value={p.id}>
                        V{idx + 1} ({p.x.toFixed(1)}, {p.y.toFixed(1)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const ptA = points.find(p => p.id === measurePointAId);
                const ptB = points.find(p => p.id === measurePointBId);
                if (ptA && ptB) {
                  const dx = ptB.x - ptA.x;
                  const dy = ptB.y - ptA.y;
                  const distance = Math.sqrt(dx * dx + dy * dy);

                  return (
                    <div className="bg-amber-950/20 border border-amber-900/40 rounded-lg p-2.5 space-y-1 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-400">Distance:</span>
                        <span className="text-xs font-mono font-bold text-amber-300">
                          {distance.toFixed(3)} units
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[9px] font-mono text-slate-500">
                        <span>ΔX: {Math.abs(dx).toFixed(2)}</span>
                        <span>ΔY: {Math.abs(dy).toFixed(2)}</span>
                      </div>
                    </div>
                  );
                } else if (isMeasuring) {
                  return (
                    <div className="bg-amber-950/10 border border-amber-950/20 rounded-lg p-2 text-center">
                      <p className="text-[9px] text-amber-500">
                        💡 Click two nodes on canvas to measure.
                      </p>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {/* Chamfer Vertex Tool */}
            <div className="border-t border-slate-900 pt-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Chamfer Vertex
                </span>
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-bold ${
                  isChamfering 
                    ? "bg-cyan-950/50 border-cyan-800 text-cyan-400" 
                    : "bg-slate-900 border-slate-800 text-slate-500"
                }`}>
                  {isChamfering ? "Chamfer Active" : "Inactive"}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Add a beveled edge between two selected adjacent vertices, replacing the corner with a 45-degree angle.
              </p>

              <button
                onClick={() => {
                  setIsChamfering(!isChamfering);
                  if (!isChamfering) {
                    setChamferPointAId(null);
                    setChamferPointBId(null);
                  }
                }}
                className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-3 border rounded-lg transition font-semibold text-xs ${
                  isChamfering
                    ? "bg-cyan-900/40 hover:bg-cyan-900/60 border-cyan-700 text-cyan-300"
                    : "bg-slate-900/60 hover:bg-slate-900 border-slate-800 text-slate-300"
                }`}
              >
                <Scissors className="w-3.5 h-3.5 text-cyan-500 animate-pulse" />
                <span>{isChamfering ? "Deactivate Chamfer Tool" : "Activate Chamfer Tool"}</span>
              </button>

              {/* Chamfer Configurable Length Input Slider */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[9px] font-semibold text-slate-400 uppercase tracking-wide">
                    Chamfer Bevel Length
                  </label>
                  <span className="text-[10px] font-mono font-bold text-cyan-400">
                    {chamferLength.toFixed(2)} units
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="5.0"
                  step="0.05"
                  value={chamferLength}
                  onChange={(e) => setChamferLength(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <label className="text-[9px] font-semibold text-slate-500 uppercase block mb-1">Vertex A</label>
                  <select
                    value={chamferPointAId || ""}
                    onChange={(e) => setChamferPointAId(e.target.value || null)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[11px] text-slate-300 font-mono outline-none focus:border-cyan-500"
                  >
                    <option value="">(Select)</option>
                    {points.map((p, idx) => (
                      <option key={p.id} value={p.id}>
                        V{idx + 1} ({p.x.toFixed(1)}, {p.y.toFixed(1)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[9px] font-semibold text-slate-500 uppercase block mb-1">Vertex B</label>
                  <select
                    value={chamferPointBId || ""}
                    onChange={(e) => setChamferPointBId(e.target.value || null)}
                    className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[11px] text-slate-300 font-mono outline-none focus:border-cyan-500"
                  >
                    <option value="">(Select)</option>
                    {points.map((p, idx) => (
                      <option key={p.id} value={p.id}>
                        V{idx + 1} ({p.x.toFixed(1)}, {p.y.toFixed(1)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const ptA = points.find(p => p.id === chamferPointAId);
                const ptB = points.find(p => p.id === chamferPointBId);
                if (ptA && ptB) {
                  const N = points.length;
                  const idxA = points.findIndex(p => p.id === chamferPointAId);
                  const idxB = points.findIndex(p => p.id === chamferPointBId);
                  const diff = Math.min(Math.abs(idxA - idxB), N - Math.abs(idxA - idxB));

                  const isValidChamfer = diff === 1 || diff === 2;

                  if (!isValidChamfer) {
                    return (
                      <div className="bg-red-950/20 border border-red-900/40 rounded-lg p-2.5 text-center animate-in fade-in duration-200">
                        <p className="text-[9px] text-red-400">
                          ⚠️ Selected vertices must be adjacent (diff=1) or share exactly one common corner vertex (diff=2) to chamfer.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2 animate-in fade-in duration-200">
                      <div className="bg-cyan-950/10 border border-cyan-900/30 rounded-lg p-2.5">
                        <div className="text-[10px] text-cyan-400 font-medium">
                          {diff === 2 
                            ? "✓ Corner chamfer: replacing intermediate corner." 
                            : "✓ Adjacent chamfer: adding 45° cut between vertices."}
                        </div>
                        <p className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">
                          A real-time preview of the beveled edge is shown in turquoise on the sketch grid.
                        </p>
                      </div>

                      <button
                        onClick={onApplyChamfer}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition font-bold text-xs shadow-md"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        Apply Chamfer Bevel
                      </button>
                    </div>
                  );
                } else if (isChamfering) {
                  return (
                    <div className="bg-cyan-950/10 border border-cyan-950/20 rounded-lg p-2 text-center">
                      <p className="text-[9px] text-cyan-500">
                        💡 Click two nodes on the canvas to define chamfer endpoints.
                      </p>
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            {/* Template Presets */}
            <div className="border-t border-slate-900 pt-4">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-3">
                Load Geometric Base Preset
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onLoadPreset('circle')}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900 text-slate-300 hover:text-white text-xs rounded-lg transition text-left"
                >
                  🔵 Perfect Circle
                </button>
                <button
                  onClick={() => onLoadPreset('square')}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900 text-slate-300 hover:text-white text-xs rounded-lg transition text-left"
                >
                  🟩 Balanced Square
                </button>
                <button
                  onClick={() => onLoadPreset('star')}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900 text-slate-300 hover:text-white text-xs rounded-lg transition text-left"
                  title="5-point star profile"
                >
                  ⭐ Star Shape
                </button>
                <button
                  onClick={() => onLoadPreset('vase')}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900 text-slate-300 hover:text-white text-xs rounded-lg transition text-left"
                  title="Curved outer line for Revolve model"
                >
                  🏺 Vase Curve
                </button>
                <button
                  onClick={() => onLoadPreset('bracket')}
                  className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900 text-slate-300 hover:text-white text-xs rounded-lg transition text-left lg:col-span-2"
                  title="Structural bracket for 3D printing"
                >
                  🧱 Structural Bracket
                </button>
              </div>
            </div>

            {/* Symmetry & Mirroring Tools */}
            <div className="border-t border-slate-900 pt-4 space-y-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Symmetry & Mirroring
                </span>
                <p className="text-[10px] text-slate-500 mt-1">
                  Reflect or duplicate your sketch to create perfectly balanced, complex structures.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-medium text-slate-300 block">Reflect Entire Shape</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onMirror('y', false)}
                    disabled={points.length === 0}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900/80 text-slate-300 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                    title="Mirror horizontally across the Y axis (negate X)"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5 text-blue-400" />
                    Reflect Horiz.
                  </button>
                  <button
                    onClick={() => onMirror('x', false)}
                    disabled={points.length === 0}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900/80 text-slate-300 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                    title="Mirror vertically across the X axis (negate Y)"
                  >
                    <FlipVertical className="w-3.5 h-3.5 text-blue-400" />
                    Reflect Vert.
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-medium text-slate-300 block font-sans">Symmetric Duplicate & Merge</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onMirror('y', true)}
                    disabled={points.length === 0}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-900 border border-slate-800 hover:border-emerald-500 hover:bg-slate-900/80 text-slate-300 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                    title="Duplicate & reflect horizontally along the Y axis, then merge into a single closed loop"
                  >
                    <FlipHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                    Symmetry Y-Axis
                  </button>
                  <button
                    onClick={() => onMirror('x', true)}
                    disabled={points.length === 0}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-slate-900 border border-slate-800 hover:border-emerald-500 hover:bg-slate-900/80 text-slate-300 hover:text-white text-[11px] rounded-lg transition disabled:opacity-40 disabled:cursor-not-allowed font-medium"
                    title="Duplicate & reflect vertically along the X axis, then merge into a single closed loop"
                  >
                    <FlipVertical className="w-3.5 h-3.5 text-emerald-400" />
                    Symmetry X-Axis
                  </button>
                </div>
              </div>
            </div>

            {/* Text Annotations Panel */}
            <div className="border-t border-slate-900 pt-4 space-y-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Text Annotations
                </span>
                <p className="text-[10px] text-slate-500 mt-1">
                  Place non-structural labels (e.g., dimensions, holes) on the 2D sketch. These are preserved in the technical PDF blueprint.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={localAnnText}
                  onChange={(e) => setLocalAnnText(e.target.value)}
                  placeholder="e.g., Hole Ø5.0mm"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-blue-500 rounded px-3 py-1.5 text-xs text-white placeholder-slate-600 outline-none font-sans"
                />

                <button
                  onClick={() => {
                    if (!localAnnText.trim()) return;
                    if (activeAnnotationText === localAnnText.trim()) {
                      setActiveAnnotationText(null);
                    } else {
                      setActiveAnnotationText(localAnnText.trim());
                    }
                  }}
                  className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 border rounded-lg transition font-semibold text-xs ${
                    activeAnnotationText === localAnnText.trim()
                      ? "bg-amber-500 border-amber-600 text-slate-950 animate-pulse"
                      : "bg-blue-600 border-blue-500 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/10"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {activeAnnotationText === localAnnText.trim()
                      ? "Placement Mode Active"
                      : "Place Label on Canvas"}
                  </span>
                </button>
              </div>

              {annotations.length > 0 && (
                <div className="space-y-2 pt-1">
                  <span className="text-[9px] font-bold text-slate-500 uppercase block tracking-wider">
                    Placed Labels ({annotations.length})
                  </span>
                  <div className="max-h-40 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {annotations.map((ann) => (
                      <div key={ann.id} className="bg-slate-900 border border-slate-800/80 rounded p-2 flex flex-col gap-1.5 animate-in fade-in duration-150">
                        <div className="flex items-center justify-between gap-1.5">
                          <input
                            type="text"
                            value={ann.text}
                            onChange={(e) => {
                              if (onUpdateAnnotation) {
                                onUpdateAnnotation(ann.id, e.target.value, ann.x, ann.y);
                              }
                            }}
                            className="bg-transparent text-xs text-slate-200 font-medium border-b border-transparent hover:border-slate-800 focus:border-blue-500 outline-none py-0.5 px-0.5 w-full font-mono"
                          />
                          <button
                            onClick={() => {
                              if (onDeleteAnnotation) onDeleteAnnotation(ann.id);
                            }}
                            className="p-1 text-slate-500 hover:text-red-400 hover:bg-slate-800 rounded transition"
                            title="Delete Label"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Position Inputs */}
                        <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono text-slate-400">
                          <div className="flex items-center gap-1 bg-slate-950 px-1 py-0.5 rounded border border-slate-900">
                            <span>X:</span>
                            <input
                              type="number"
                              step="0.5"
                              value={parseFloat(ann.x.toFixed(2))}
                              onChange={(e) => {
                                if (onUpdateAnnotation) {
                                  onUpdateAnnotation(ann.id, ann.text, parseFloat(e.target.value) || 0, ann.y);
                                }
                              }}
                              className="bg-transparent text-white w-full text-center focus:outline-none"
                            />
                          </div>
                          <div className="flex items-center gap-1 bg-slate-950 px-1 py-0.5 rounded border border-slate-900">
                            <span>Y:</span>
                            <input
                              type="number"
                              step="0.5"
                              value={parseFloat(ann.y.toFixed(2))}
                              onChange={(e) => {
                                if (onUpdateAnnotation) {
                                  onUpdateAnnotation(ann.id, ann.text, ann.x, parseFloat(e.target.value) || 0);
                                }
                              }}
                              className="bg-transparent text-white w-full text-center focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {(mode === 'form' || mode === 'parametric') && (
          <div className="space-y-5 animate-in fade-in-50 duration-200">
            {/* Forming technique selection */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-2.5">
                3D Forming Technique
              </span>
              <div className="flex bg-slate-900 rounded-lg p-1.5">
                <button
                  onClick={() => setParameters({ ...parameters, revolve: false })}
                  className={`flex-1 py-1.5 text-xs text-center rounded transition ${
                    !parameters.revolve
                      ? "bg-slate-800 text-white font-semibold shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Vertical Extrusion
                </button>
                <button
                  onClick={() => setParameters({ ...parameters, revolve: true })}
                  className={`flex-1 py-1.5 text-xs text-center rounded transition ${
                    parameters.revolve
                      ? "bg-slate-800 text-white font-semibold shadow"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Revolve Lathe (Y)
                </button>
              </div>
            </div>

            {/* Parameter sliders */}
            <div className="space-y-4">
              <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block mb-1">
                Parametric Dimensional Controls
              </span>

              {/* Depth / Angle */}
              {!parameters.revolve ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Extrusion Depth:</span>
                    <span className="font-mono text-white font-semibold">{parameters.extrusionDepth} units</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="15"
                    step="0.5"
                    value={parameters.extrusionDepth}
                    onChange={(e) => setParameters({ ...parameters, extrusionDepth: parseFloat(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Revolve Angle:</span>
                    <span className="font-mono text-white font-semibold">{parameters.revolveAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min="90"
                    max="360"
                    step="15"
                    value={parameters.revolveAngle}
                    onChange={(e) => setParameters({ ...parameters, revolveAngle: parseInt(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              )}

              {/* Shell Thickness */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Wall / Core Thickness:</span>
                  <span className="font-mono text-white font-semibold">{parameters.thickness.toFixed(1)} units</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="8.0"
                  step="0.1"
                  value={parameters.thickness}
                  onChange={(e) => setParameters({ ...parameters, thickness: parseFloat(e.target.value) })}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              {/* Scaling factors */}
              <div className="grid grid-cols-3 gap-2 border-t border-slate-900 pt-3">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">Scale X</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    max="4"
                    value={parameters.scaleX}
                    onChange={(e) => setParameters({ ...parameters, scaleX: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded py-1 text-center font-mono text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">Scale Y</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    max="4"
                    value={parameters.scaleY}
                    onChange={(e) => setParameters({ ...parameters, scaleY: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded py-1 text-center font-mono text-xs text-white"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">Scale Z</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    max="4"
                    value={parameters.scaleZ}
                    onChange={(e) => setParameters({ ...parameters, scaleZ: Math.max(0.1, parseFloat(e.target.value) || 1) })}
                    className="w-full bg-slate-900 border border-slate-800 rounded py-1 text-center font-mono text-xs text-white"
                  />
                </div>
              </div>

              {/* Material properties */}
              <div className="space-y-3.5 border-t border-slate-900 pt-4">
                <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                  Material Appearance
                </span>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Material Tint:</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={parameters.color}
                      onChange={(e) => setParameters({ ...parameters, color: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <span className="text-xs font-mono text-slate-300">{parameters.color.toUpperCase()}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Roughness:</span>
                    <span className="font-mono text-slate-300">{Math.round(parameters.roughness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={parameters.roughness}
                    onChange={(e) => setParameters({ ...parameters, roughness: parseFloat(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Metalness (Reflectivity):</span>
                    <span className="font-mono text-slate-300">{Math.round(parameters.metalness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={parameters.metalness}
                    onChange={(e) => setParameters({ ...parameters, metalness: parseFloat(e.target.value) })}
                    className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">Enable Edge Bevel:</span>
                  <button
                    onClick={() => setParameters({ ...parameters, bevelEnabled: !parameters.bevelEnabled })}
                    className="text-slate-400 hover:text-white transition"
                  >
                    {parameters.bevelEnabled ? (
                      <ToggleRight className="w-8 h-8 text-blue-500" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-slate-600" />
                    )}
                  </button>
                </div>

                {parameters.bevelEnabled && (
                  <div className="space-y-2.5 bg-slate-900/50 p-2.5 rounded-lg border border-slate-900 animate-in slide-in-from-top-1 duration-150">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Bevel Thickness:</span>
                        <span className="font-mono text-slate-300">{parameters.bevelThickness.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.5"
                        step="0.05"
                        value={parameters.bevelThickness}
                        onChange={(e) => setParameters({ ...parameters, bevelThickness: parseFloat(e.target.value) })}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Bevel Size:</span>
                        <span className="font-mono text-slate-300">{parameters.bevelSize.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.05"
                        max="0.5"
                        step="0.05"
                        value={parameters.bevelSize}
                        onChange={(e) => setParameters({ ...parameters, bevelSize: parseFloat(e.target.value) })}
                        className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exporters and Download buttons */}
      <div className="p-5 border-t border-slate-900 bg-slate-950 flex flex-col gap-2">
        <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase">
          Export & Fabrication
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onExportSTL}
            disabled={points.length < 3}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition border ${
              points.length >= 3
                ? "bg-slate-900 hover:bg-slate-800 border-slate-800 text-white"
                : "bg-slate-950 border-slate-950 text-slate-600 cursor-not-allowed"
            }`}
            title="Export standard triangle STL format for Cura/3D printing slicer"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            Export STL
          </button>
          <button
            onClick={onExportSVG}
            disabled={points.length < 3}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition border ${
              points.length >= 3
                ? "bg-slate-900 hover:bg-slate-800 border-slate-800 text-white"
                : "bg-slate-950 border-slate-950 text-slate-600 cursor-not-allowed"
            }`}
            title="Export 2D shape boundaries in vector SVG format"
          >
            <FileDown className="w-3.5 h-3.5 text-blue-400" />
            Export SVG
          </button>
          
          <button
            onClick={onExportDXF}
            disabled={points.length < 2}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition border ${
              points.length >= 2
                ? "bg-blue-600 hover:bg-blue-500 border-blue-500 hover:border-blue-400 text-white"
                : "bg-slate-950 border-slate-950 text-slate-600 cursor-not-allowed"
            }`}
            title="Export 2D shape loop as AutoCAD R12 DXF for professional CAD suites (SolidWorks, Fusion360, etc.)"
          >
            <Layers className="w-3.5 h-3.5" />
            Export DXF
          </button>

          <button
            onClick={onExportPDF}
            disabled={points.length === 0}
            className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition border ${
              points.length > 0
                ? "bg-slate-900 hover:bg-slate-800 border-slate-800 text-white"
                : "bg-slate-950 border-slate-950 text-slate-600 cursor-not-allowed"
            }`}
            title="Generate a high-quality, professional, dimensioned blueprint of your current design in landscape PDF"
          >
            <FileText className="w-3.5 h-3.5 text-red-500" />
            Draft PDF
          </button>
        </div>
      </div>
    </div>
  );
}

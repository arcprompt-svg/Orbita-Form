import { AppMode, Point2D, ModelParameters } from "../types";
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
  Download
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
  onExportSTL: () => void;
  onExportSVG: () => void;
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
  onExportSTL,
  onExportSVG,
}: ToolbarProps) {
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
        </div>
      </div>
    </div>
  );
}

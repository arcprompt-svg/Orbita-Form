import { useEffect, useRef, useState, MouseEvent } from "react";
import * as THREE from "three";
import { AppMode, Point2D, ModelParameters } from "../types";
import { Grid, Eye, RotateCw, Trash2, Maximize2, Compass } from "lucide-react";

interface ThreeCanvasProps {
  mode: AppMode;
  points: Point2D[];
  parameters: ModelParameters;
  snapToGrid: boolean;
  gridSize: number;
  onAddPoint: (x: number, y: number) => void;
  onUpdatePoint: (id: string, x: number, y: number) => void;
  onDeletePoint: (id: string) => void;
  selectedPointId: string | null;
  onSelectPoint: (id: string | null) => void;
}

export default function ThreeCanvas({
  mode,
  points,
  parameters,
  snapToGrid,
  gridSize,
  onAddPoint,
  onUpdatePoint,
  onDeletePoint,
  selectedPointId,
  onSelectPoint,
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const sketchGroupRef = useRef<THREE.Group | null>(null);
  const pointsSpheresRef = useRef<{ [id: string]: THREE.Mesh }>({});

  const [hoveredPoint, setHoveredPoint] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [cameraView, setCameraView] = useState<'iso' | 'top' | 'front'>('iso');

  // Mouse rotation control for 3D model
  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: 0.5, y: -0.5 }); // Initial angles

  // Setup scene
  useEffect(() => {
    if (!containerRef.current) return;

    // Create scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0c10); // Elegant deep black-blue
    sceneRef.current = scene;

    // Create camera
    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    cameraRef.current = camera;
    updateCameraPosition('iso');

    // Create renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Remove existing canvases
    while (containerRef.current.firstChild) {
      containerRef.current.removeChild(containerRef.current.firstChild);
    }
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Add Grid
    const gridHelper = new THREE.GridHelper(40, 40, 0x3b82f6, 0x1e293b);
    gridHelper.position.y = -0.01; // Slightly below zero plane to prevent z-fighting
    scene.add(gridHelper);

    // Add Ambient Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    // Add Key Light
    const keyLight = new THREE.DirectionalLight(0xffffff, 0.8);
    keyLight.position.set(15, 30, 15);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    // Add Fill Light
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.4); // Subtle blue fill light for modern look
    fillLight.position.set(-15, 10, -15);
    scene.add(fillLight);

    // Add Model Group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    // Add Sketch Group
    const sketchGroup = new THREE.Group();
    scene.add(sketchGroup);
    sketchGroupRef.current = sketchGroup;

    // Animation loop
    let animationId: number;
    const animate = () => {
      animationId = requestAnimationFrame(animate);

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        // Apply rotation to model group when in 3D (form/parametric) mode
        if (modelGroupRef.current) {
          if (mode === 'sketch') {
            // Keep sketch orientation flat
            modelGroupRef.current.rotation.set(0, 0, 0);
          } else {
            // Smoothly interpolate to dragged rotation
            modelGroupRef.current.rotation.x += (rotationRef.current.x - modelGroupRef.current.rotation.x) * 0.15;
            modelGroupRef.current.rotation.y += (rotationRef.current.y - modelGroupRef.current.rotation.y) * 0.15;
          }
        }
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      if (cameraRef.current && rendererRef.current) {
        cameraRef.current.aspect = width / height;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(width, height);
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
    };
  }, []);

  // Update Camera View preset
  const updateCameraPosition = (view: 'iso' | 'top' | 'front') => {
    if (!cameraRef.current) return;
    setCameraView(view);
    if (view === 'iso') {
      cameraRef.current.position.set(0, 22, 28);
      cameraRef.current.lookAt(0, 0, 0);
    } else if (view === 'top') {
      cameraRef.current.position.set(0, 32, 0);
      cameraRef.current.lookAt(0, 0, 0);
    } else if (view === 'front') {
      cameraRef.current.position.set(0, 0, 32);
      cameraRef.current.lookAt(0, 0, 0);
    }
  };

  useEffect(() => {
    if (mode === 'sketch') {
      updateCameraPosition('top');
    } else {
      updateCameraPosition('iso');
    }
  }, [mode]);

  // Handle building 3D geometry
  useEffect(() => {
    if (!sceneRef.current || !modelGroupRef.current) return;

    // Clear old model meshes
    while (modelGroupRef.current.children.length > 0) {
      modelGroupRef.current.remove(modelGroupRef.current.children[0]);
    }

    if (points.length < 3) return;

    try {
      // Create three.js Shape from 2D points
      const shape = new THREE.Shape();
      // Translate to start
      shape.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) {
        shape.lineTo(points[i].x, points[i].y);
      }
      shape.closePath();

      let geometry: THREE.BufferGeometry;

      if (parameters.revolve) {
        // Revolve shape around the Y axis
        // LatheGeometry expects Vector2 on the positive X plane
        const revolvePoints = points.map(p => new THREE.Vector2(Math.max(0.1, p.x), p.y));
        const latheSegments = 40;
        const phiStart = 0;
        const phiLength = (parameters.revolveAngle / 360) * Math.PI * 2;
        geometry = new THREE.LatheGeometry(revolvePoints, latheSegments, phiStart, phiLength);
        
        // Reorient revolve mesh so it stands up elegantly
        geometry.rotateX(-Math.PI / 2);
      } else {
        // Extrude shape vertically
        geometry = new THREE.ExtrudeGeometry(shape, {
          depth: parameters.extrusionDepth,
          bevelEnabled: parameters.bevelEnabled,
          bevelThickness: parameters.bevelThickness,
          bevelSize: parameters.bevelSize,
          bevelSegments: parameters.bevelSegments,
          steps: 1,
        });

        // Center origin slightly so rotation rotates around center
        geometry.center();
      }

      // Apply scale parameters
      geometry.scale(parameters.scaleX, parameters.scaleY, parameters.scaleZ);

      // Standard modern CAD material
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(parameters.color),
        roughness: parameters.roughness,
        metalness: parameters.metalness,
        side: THREE.DoubleSide,
        flatShading: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Wrap in double side or add wireframe overlay
      modelGroupRef.current.add(mesh);

      // Optionally draw a subtle wireframe outline
      const wireframeGeo = new THREE.EdgesGeometry(geometry);
      const wireframeMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        linewidth: 1,
        transparent: true,
        opacity: 0.2,
      });
      const wireframe = new THREE.LineSegments(wireframeGeo, wireframeMat);
      modelGroupRef.current.add(wireframe);

    } catch (e) {
      console.error("Failed to generate geometry", e);
    }
  }, [points, parameters]);

  // Handle rendering sketch overlays in 2D mode
  useEffect(() => {
    if (!sceneRef.current || !sketchGroupRef.current) return;

    // Clear old sketch visuals
    while (sketchGroupRef.current.children.length > 0) {
      sketchGroupRef.current.remove(sketchGroupRef.current.children[0]);
    }
    pointsSpheresRef.current = {};

    if (mode !== 'sketch') return;

    // Draw lines connecting points
    if (points.length > 0) {
      const linePoints: THREE.Vector3[] = [];
      points.forEach((p) => {
        linePoints.push(new THREE.Vector3(p.x, 0, p.y));
      });
      // Close loop
      if (points.length >= 3) {
        linePoints.push(new THREE.Vector3(points[0].x, 0, points[0].y));
      }

      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        linewidth: 2,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      sketchGroupRef.current.add(line);

      // Draw active vertices as spheres
      points.forEach((p) => {
        const isSelected = p.id === selectedPointId;
        const isHovered = p.id === hoveredPoint;

        const sphereGeo = new THREE.SphereGeometry(isSelected ? 0.35 : 0.25, 16, 16);
        const sphereMat = new THREE.MeshBasicMaterial({
          color: isSelected ? 0xef4444 : isHovered ? 0x10b981 : 0x3b82f6,
        });

        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        sphere.position.set(p.x, 0, p.y);
        sketchGroupRef.current.add(sphere);

        // Store reference for raycasting vertices
        pointsSpheresRef.current[p.id] = sphere;
      });
    }
  }, [points, mode, selectedPointId, hoveredPoint]);

  // Raycaster utility to find exact ground plane or vertex click
  const getRaycastData = (event: MouseEvent<HTMLDivElement>) => {
    if (!rendererRef.current || !cameraRef.current) return null;

    const rect = rendererRef.current.domElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    // 1. Raycast against vertex spheres to select/drag
    const meshes = Object.values(pointsSpheresRef.current) as THREE.Mesh[];
    if (meshes.length > 0) {
      const intersects = raycaster.intersectObjects(meshes);
      if (intersects.length > 0) {
        const hitMesh = intersects[0].object as THREE.Mesh;
        // Find corresponding point ID
        const pointId = Object.keys(pointsSpheresRef.current).find(
          (key) => pointsSpheresRef.current[key] === hitMesh
        );
        if (pointId) {
          return { type: 'vertex' as const, id: pointId, intersect: intersects[0] };
        }
      }
    }

    // 2. Raycast against invisible ground plane (Y = 0)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const target = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane, target)) {
      return { type: 'plane' as const, point: target };
    }

    return null;
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (mode !== 'sketch') {
      // Rotate 3D geometry
      isDraggingRef.current = true;
      previousMousePositionRef.current = {
        x: event.clientX,
        y: event.clientY,
      };
      return;
    }

    const rayData = getRaycastData(event);
    if (!rayData) return;

    if (rayData.type === 'vertex') {
      onSelectPoint(rayData.id);
    } else if (rayData.type === 'plane') {
      // Clear selection if clicking on blank canvas
      onSelectPoint(null);
      
      let finalX = rayData.point.x;
      let finalZ = rayData.point.z;

      if (snapToGrid) {
        finalX = Math.round(finalX / gridSize) * gridSize;
        finalZ = Math.round(finalZ / gridSize) * gridSize;
      }

      onAddPoint(finalX, finalZ);
    }
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (isDraggingRef.current && mode !== 'sketch') {
      // Handle drag rotation
      const deltaX = event.clientX - previousMousePositionRef.current.x;
      const deltaY = event.clientY - previousMousePositionRef.current.y;

      rotationRef.current = {
        x: rotationRef.current.x + deltaY * 0.015,
        y: rotationRef.current.y + deltaX * 0.015,
      };

      previousMousePositionRef.current = {
        x: event.clientX,
        y: event.clientY,
      };
      return;
    }

    // Update coordinates and hovers
    const rayData = getRaycastData(event);
    if (rayData) {
      if (rayData.type === 'plane') {
        let fx = rayData.point.x;
        let fz = rayData.point.z;
        if (snapToGrid) {
          fx = Math.round(fx / gridSize) * gridSize;
          fz = Math.round(fz / gridSize) * gridSize;
        }
        setCoords({ x: fx, z: fz });
        setHoveredPoint(null);
      } else if (rayData.type === 'vertex') {
        setHoveredPoint(rayData.id);
        const pMesh = pointsSpheresRef.current[rayData.id];
        if (pMesh) {
          setCoords({ x: pMesh.position.x, z: pMesh.position.z });
        }
      }
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div className="relative w-full h-full select-none" id="canvas-workspace">
      {/* 3D WebGL Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-crosshair outline-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />

      {/* Floating Canvas UI Overlays */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 z-10 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 backdrop-blur pointer-events-auto">
          <Compass className="w-3.5 h-3.5 text-blue-400" />
          <span className="font-semibold text-white uppercase tracking-wider text-[10px]">
            {mode} mode
          </span>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        </div>

        {/* Coords display */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-slate-400 backdrop-blur flex flex-col gap-1 w-36 pointer-events-auto">
          <div className="flex justify-between">
            <span>Grid X:</span>
            <span className="text-white font-semibold">{coords.x.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Grid Y:</span>
            <span className="text-white font-semibold">{coords.z.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Camera and Grid settings right corner */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-10 pointer-events-auto">
        {/* Preset Views */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-1.5 backdrop-blur flex gap-1 items-center">
          <button
            onClick={() => updateCameraPosition('iso')}
            className={`px-2 py-1 text-[10px] font-medium rounded transition-all ${
              cameraView === 'iso'
                ? "bg-blue-600 text-white shadow"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Isometric View"
          >
            3D ISO
          </button>
          <button
            onClick={() => updateCameraPosition('top')}
            className={`px-2 py-1 text-[10px] font-medium rounded transition-all ${
              cameraView === 'top'
                ? "bg-blue-600 text-white shadow"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Top (2D) View"
          >
            TOP (2D)
          </button>
          <button
            onClick={() => updateCameraPosition('front')}
            className={`px-2 py-1 text-[10px] font-medium rounded transition-all ${
              cameraView === 'front'
                ? "bg-blue-600 text-white shadow"
                : "text-slate-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Front View"
          >
            FRONT
          </button>
        </div>

        {/* Selected Vertex Helper HUD */}
        {selectedPointId && mode === 'sketch' && (
          <div className="bg-slate-900/90 border border-red-900/50 rounded-lg p-3 backdrop-blur w-48 flex flex-col gap-2 shadow-lg animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center justify-between text-[11px] text-red-400 font-semibold">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Selected Vertex
              </span>
              <button
                onClick={() => onDeletePoint(selectedPointId)}
                className="p-1 hover:bg-red-500/20 rounded text-red-400 transition"
                title="Delete Point"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            
            {/* Coordinate input values */}
            {(() => {
              const pt = points.find(p => p.id === selectedPointId);
              if (!pt) return null;
              return (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Coord X:</span>
                    <input
                      type="number"
                      step="0.5"
                      value={pt.x}
                      onChange={(e) => onUpdatePoint(pt.id, parseFloat(e.target.value) || 0, pt.y)}
                      className="w-20 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Coord Y:</span>
                    <input
                      type="number"
                      step="0.5"
                      value={pt.y}
                      onChange={(e) => onUpdatePoint(pt.id, pt.x, parseFloat(e.target.value) || 0)}
                      className="w-20 bg-slate-800 border border-slate-700 rounded px-1.5 py-0.5 text-white font-mono text-center"
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Grid Guide Overlay instructions */}
      {mode === 'sketch' && points.length < 3 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/80 border border-blue-900/40 rounded-full px-4 py-2 text-xs text-blue-300 font-medium tracking-wide backdrop-blur-md shadow-xl flex items-center gap-2 pointer-events-none animate-bounce">
          <Grid className="w-4 h-4 text-blue-400" />
          {points.length === 0
            ? "Click on the grid to add your first sketch vertex."
            : points.length === 1
            ? "Click again to draw your first line segment."
            : "Click a third point to close and formulate a 3D profile."}
        </div>
      )}

      {/* Interactive visual tutorial tip for 3D rot */}
      {mode !== 'sketch' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/80 border border-slate-800 rounded-full px-4 py-1.5 text-[11px] text-slate-400 backdrop-blur shadow pointer-events-none flex items-center gap-1.5">
          <RotateCw className="w-3.5 h-3.5 text-slate-500 animate-spin" style={{ animationDuration: '6s' }} />
          <span>Click and drag to rotate the 3D form</span>
        </div>
      )}
    </div>
  );
}

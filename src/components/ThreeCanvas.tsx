import { useEffect, useRef, useState, MouseEvent } from "react";
import * as THREE from "three";
import { AppMode, Point2D, ModelParameters, TextAnnotation } from "../types";
import { Grid, Eye, RotateCw, Trash2, Maximize2, Compass, Magnet, MousePointerClick } from "lucide-react";

/**
 * Mathematically determines if a vertex is a sharp structural 'corner'
 * or a soft smoothed subdivision 'fillet' based on vertex curvature.
 */
export function getVertexRole(points: Point2D[], idx: number): 'corner' | 'fillet' {
  if (points.length < 3) return 'corner';
  const prev = points[(idx - 1 + points.length) % points.length];
  const curr = points[idx];
  const next = points[(idx + 1) % points.length];

  const v1 = { x: prev.x - curr.x, y: prev.y - curr.y };
  const v2 = { x: next.x - curr.x, y: next.y - curr.y };

  const len1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const len2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  if (len1 === 0 || len2 === 0) return 'corner';

  // Compute interior angle
  const dot = v1.x * v2.x + v1.y * v2.y;
  const cosAngle = dot / (len1 * len2);
  const angle = Math.acos(Math.max(-1, Math.min(1, cosAngle))) * (180 / Math.PI);

  // Smooth fillets have flat/obtuse angles (>= 135 degrees)
  return angle >= 135 ? 'fillet' : 'corner';
}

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
  showGrid: boolean;
  measurePointAId: string | null;
  measurePointBId: string | null;
  isMagnetMode: boolean;
  annotations: TextAnnotation[];
  onAddAnnotation?: (text: string, x: number, y: number) => void;
  onDeleteAnnotation?: (id: string) => void;
  activeAnnotationText: string | null;
  setActiveAnnotationText: (text: string | null) => void;
  isChamfering?: boolean;
  chamferPointAId?: string | null;
  chamferPointBId?: string | null;
  chamferLength?: number;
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
  showGrid,
  measurePointAId,
  measurePointBId,
  isMagnetMode,
  annotations,
  onAddAnnotation,
  onDeleteAnnotation,
  activeAnnotationText,
  setActiveAnnotationText,
  isChamfering = false,
  chamferPointAId = null,
  chamferPointBId = null,
  chamferLength = 1.0,
}: ThreeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const sketchGroupRef = useRef<THREE.Group | null>(null);
  const pointsSpheresRef = useRef<{ [id: string]: THREE.Mesh }>({});
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);

  const [hoveredPoint, setHoveredPoint] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [cameraView, setCameraView] = useState<'iso' | 'top' | 'front'>('iso');
  const [isSnappedState, setIsSnappedState] = useState<boolean>(false);

  // Mouse rotation control for 3D model
  const isDraggingRef = useRef(false);
  const isDraggingVertexRef = useRef(false);
  const draggedVertexIdRef = useRef<string | null>(null);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: 0.5, y: -0.5 }); // Initial angles

  const annotationsRef = useRef(annotations);
  const modeRef = useRef(mode);

  useEffect(() => {
    annotationsRef.current = annotations;
  }, [annotations]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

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
    gridHelper.visible = showGrid;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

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
        const currentMode = modeRef.current;
        // Apply rotation to model group when in 3D (form/parametric) mode
        if (modelGroupRef.current) {
          if (currentMode === 'sketch') {
            // Keep sketch orientation flat
            modelGroupRef.current.rotation.set(0, 0, 0);
          } else {
            // Smoothly interpolate to dragged rotation
            modelGroupRef.current.rotation.x += (rotationRef.current.x - modelGroupRef.current.rotation.x) * 0.15;
            modelGroupRef.current.rotation.y += (rotationRef.current.y - modelGroupRef.current.rotation.y) * 0.15;
          }
        }
        rendererRef.current.render(sceneRef.current, cameraRef.current);

        // Project annotations directly to screen coordinates for top-tier UI tracking
        const currentAnns = annotationsRef.current;
        if (containerRef.current) {
          const width = containerRef.current.clientWidth;
          const height = containerRef.current.clientHeight;
          const tempV = new THREE.Vector3();

          // Hide all annotation overlays if not in sketch mode
          const overlays = document.querySelectorAll('[id^="ann-overlay-"]');
          if (currentMode !== 'sketch') {
            overlays.forEach((el) => {
              (el as HTMLElement).style.display = 'none';
            });
          } else if (currentAnns) {
            currentAnns.forEach((ann) => {
              const el = document.getElementById(`ann-overlay-${ann.id}`);
              if (el) {
                tempV.set(ann.x, 0, ann.y);
                tempV.project(cameraRef.current!);
                const isBehind = tempV.z > 1;
                if (isBehind) {
                  el.style.display = 'none';
                } else {
                  const px = (tempV.x * 0.5 + 0.5) * width;
                  const py = (-(tempV.y * 0.5) + 0.5) * height;
                  el.style.left = `${px}px`;
                  el.style.top = `${py}px`;
                  el.style.display = 'flex';
                }
              }
            });
          }
        }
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

  // Dynamically toggle grid helper visibility
  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = showGrid;
    }
  }, [showGrid]);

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
      points.forEach((p, idx) => {
        const isSelected = p.id === selectedPointId;
        const isHovered = p.id === hoveredPoint;
        const role = getVertexRole(points, idx);

        let col = 0x3b82f6; // Default Corner point color (Vibrant blue)
        if (isSelected) {
          col = 0xef4444; // Selected Crimson Red
        } else if (isHovered) {
          col = 0x10b981; // Hovered Emerald Green
        } else if (role === 'fillet') {
          col = 0xec4899; // Fillet/Curve Electric Pink
        }

        const sphereGeo = new THREE.SphereGeometry(isSelected ? 0.35 : 0.25, 16, 16);
        const sphereMat = new THREE.MeshBasicMaterial({
          color: col,
        });

        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        sphere.position.set(p.x, 0, p.y);
        sketchGroupRef.current.add(sphere);

        // Store reference for raycasting vertices
        pointsSpheresRef.current[p.id] = sphere;
      });

      // Draw active measurement visualization if both selected
      if (measurePointAId && measurePointBId) {
        const pA = points.find(p => p.id === measurePointAId);
        const pB = points.find(p => p.id === measurePointBId);
        if (pA && pB) {
          const measurePoints = [
            new THREE.Vector3(pA.x, 0.02, pA.y),
            new THREE.Vector3(pB.x, 0.02, pB.y)
          ];
          const measureGeo = new THREE.BufferGeometry().setFromPoints(measurePoints);
          const measureMat = new THREE.LineDashedMaterial({
            color: 0xf59e0b, // Warm gold
            dashSize: 0.3,
            gapSize: 0.15,
          });
          const measureLine = new THREE.Line(measureGeo, measureMat);
          measureLine.computeLineDistances();
          sketchGroupRef.current.add(measureLine);

          // Highlight concentric rings
          const ringGeo = new THREE.RingGeometry(0.38, 0.45, 32);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
          
          const ringA = new THREE.Mesh(ringGeo, ringMat);
          ringA.position.set(pA.x, 0.03, pA.y);
          ringA.rotation.x = Math.PI / 2;
          sketchGroupRef.current.add(ringA);

          const ringB = new THREE.Mesh(ringGeo, ringMat);
          ringB.position.set(pB.x, 0.03, pB.y);
          ringB.rotation.x = Math.PI / 2;
          sketchGroupRef.current.add(ringB);
        }
      }

      // Draw active chamfer visualization if active and points selected
      if (isChamfering && chamferPointAId && chamferPointBId) {
        const pA = points.find(p => p.id === chamferPointAId);
        const pB = points.find(p => p.id === chamferPointBId);
        if (pA && pB) {
          // Highlight nodes with Cyan rings
          const ringGeo = new THREE.RingGeometry(0.38, 0.45, 32);
          const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, side: THREE.DoubleSide });
          
          const ringA = new THREE.Mesh(ringGeo, ringMat);
          ringA.position.set(pA.x, 0.03, pA.y);
          ringA.rotation.x = Math.PI / 2;
          sketchGroupRef.current.add(ringA);

          const ringB = new THREE.Mesh(ringGeo, ringMat);
          ringB.position.set(pB.x, 0.03, pB.y);
          ringB.rotation.x = Math.PI / 2;
          sketchGroupRef.current.add(ringB);

          // Compute chamfer preview segment
          const N = points.length;
          const idxA = points.findIndex(p => p.id === chamferPointAId);
          const idxB = points.findIndex(p => p.id === chamferPointBId);
          if (idxA !== -1 && idxB !== -1 && idxA !== idxB) {
            const diff = Math.min(Math.abs(idxA - idxB), N - Math.abs(idxA - idxB));
            const cLength = chamferLength || 1.0;
            let previewPoints: THREE.Vector3[] = [];

            if (diff === 2) {
              // Find intermediate index C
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
                const C = points[idxC];
                const u = { x: pA.x - C.x, y: pA.y - C.y };
                const v = { x: pB.x - C.x, y: pB.y - C.y };
                const lenU = Math.sqrt(u.x * u.x + u.y * u.y);
                const lenV = Math.sqrt(v.x * v.x + v.y * v.y);
                if (lenU > 1e-4 && lenV > 1e-4) {
                  const uHat = { x: u.x / lenU, y: u.y / lenU };
                  const vHat = { x: v.x / lenV, y: v.y / lenV };
                  const diffHat = { x: uHat.x - vHat.x, y: uHat.y - vHat.y };
                  const lenDiffHat = Math.sqrt(diffHat.x * diffHat.x + diffHat.y * diffHat.y);
                  if (lenDiffHat > 1e-4) {
                    let d = cLength / lenDiffHat;
                    const maxD = Math.min(lenU, lenV) * 0.45;
                    if (d > maxD) d = maxD;
                    const APrime = new THREE.Vector3(C.x + d * uHat.x, 0.03, C.y + d * uHat.y);
                    const BPrime = new THREE.Vector3(C.x + d * vHat.x, 0.03, C.y + d * vHat.y);
                    previewPoints = [APrime, BPrime];
                  }
                }
              }
            } else if (diff === 1) {
              // Find virtual intersection corner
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
              const P_next = points[idxNext];
              const dx1 = pA.x - P_prev.x;
              const dy1 = pA.y - P_prev.y;
              const dx2 = pB.x - P_next.x;
              const dy2 = pB.y - P_next.y;
              const D = -dx1 * dy2 + dx2 * dy1;
              if (Math.abs(D) >= 1e-4) {
                const t = (-(pB.x - pA.x) * dy2 + dx2 * (pB.y - pA.y)) / D;
                const C = { x: pA.x + t * dx1, y: pA.y + t * dy1 };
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
                    let d = cLength / lenDiffHat;
                    const maxD = Math.min(lenU, lenV) * 0.45;
                    if (d > maxD) d = maxD;
                    const APrime = new THREE.Vector3(C.x + d * uHat.x, 0.03, C.y + d * uHat.y);
                    const BPrime = new THREE.Vector3(C.x + d * vHat.x, 0.03, C.y + d * vHat.y);
                    previewPoints = [APrime, BPrime];
                  }
                }
              }
            }

            if (previewPoints.length === 2) {
              const previewGeo = new THREE.BufferGeometry().setFromPoints(previewPoints);
              const previewMat = new THREE.LineBasicMaterial({
                color: 0x06b6d4, // Cyan
                linewidth: 3,
              });
              const previewLine = new THREE.Line(previewGeo, previewMat);
              sketchGroupRef.current.add(previewLine);
            }
          }
        }
      }
    }
  }, [points, mode, selectedPointId, hoveredPoint, measurePointAId, measurePointBId, isChamfering, chamferPointAId, chamferPointBId, chamferLength]);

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

  // Helper for magnet snapping
  const getMagnetSnappedCoords = (x: number, z: number, currentPointId: string | null = null): { x: number; z: number; isSnapped: boolean } => {
    if (!isMagnetMode || points.length === 0) {
      return { x, z, isSnapped: false };
    }
    
    let nearestPt: Point2D | null = null;
    let minDist = 0.5; // threshold of 0.5 units
    
    points.forEach((p) => {
      if (currentPointId && p.id === currentPointId) return; // skip self
      const dx = x - p.x;
      const dy = z - p.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDist) {
        minDist = dist;
        nearestPt = p;
      }
    });
    
    if (nearestPt) {
      return { x: (nearestPt as Point2D).x, z: (nearestPt as Point2D).y, isSnapped: true };
    }
    return { x, z, isSnapped: false };
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (activeAnnotationText && mode === 'sketch') {
      const rayData = getRaycastData(event);
      if (rayData && rayData.type === 'plane') {
        let finalX = rayData.point.x;
        let finalZ = rayData.point.z;
        if (snapToGrid) {
          finalX = Math.round(finalX / gridSize) * gridSize;
          finalZ = Math.round(finalZ / gridSize) * gridSize;
        }
        if (onAddAnnotation) {
          onAddAnnotation(activeAnnotationText, finalX, finalZ);
        }
        setActiveAnnotationText(null);
      }
      return;
    }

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
      // Initiate dragging of the vertex
      isDraggingVertexRef.current = true;
      draggedVertexIdRef.current = rayData.id;
    } else if (rayData.type === 'plane') {
      // Clear selection if clicking on blank canvas
      onSelectPoint(null);
      
      let finalX = rayData.point.x;
      let finalZ = rayData.point.z;

      // Apply Magnet Snapping
      const snapResult = getMagnetSnappedCoords(finalX, finalZ);
      if (snapResult.isSnapped) {
        finalX = snapResult.x;
        finalZ = snapResult.z;
      } else if (snapToGrid) {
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

    // Handle dragging vertex directly on the plane
    if (isDraggingVertexRef.current && draggedVertexIdRef.current && mode === 'sketch') {
      const rayData = getRaycastData(event);
      if (rayData && rayData.type === 'plane') {
        let fx = rayData.point.x;
        let fz = rayData.point.z;
        
        // Magnet snapping has higher priority than grid snapping
        const snapResult = getMagnetSnappedCoords(fx, fz, draggedVertexIdRef.current);
        if (snapResult.isSnapped) {
          fx = snapResult.x;
          fz = snapResult.z;
          setIsSnappedState(true);
        } else {
          setIsSnappedState(false);
          if (snapToGrid) {
            fx = Math.round(fx / gridSize) * gridSize;
            fz = Math.round(fz / gridSize) * gridSize;
          }
        }
        
        onUpdatePoint(draggedVertexIdRef.current, fx, fz);
        setCoords({ x: fx, z: fz });
      }
      return;
    }

    // Update coordinates and hovers
    const rayData = getRaycastData(event);
    if (rayData) {
      if (rayData.type === 'plane') {
        let fx = rayData.point.x;
        let fz = rayData.point.z;
        
        const snapResult = getMagnetSnappedCoords(fx, fz);
        if (snapResult.isSnapped) {
          fx = snapResult.x;
          fz = snapResult.z;
          setIsSnappedState(true);
        } else {
          setIsSnappedState(false);
          if (snapToGrid) {
            fx = Math.round(fx / gridSize) * gridSize;
            fz = Math.round(fz / gridSize) * gridSize;
          }
        }
        
        setCoords({ x: fx, z: fz });
        setHoveredPoint(null);
      } else if (rayData.type === 'vertex') {
        setHoveredPoint(rayData.id);
        const pMesh = pointsSpheresRef.current[rayData.id];
        if (pMesh) {
          setCoords({ x: pMesh.position.x, z: pMesh.position.z });
          setIsSnappedState(false);
        }
      }
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    isDraggingVertexRef.current = false;
    draggedVertexIdRef.current = null;
    setIsSnappedState(false);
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

      {/* HTML Annotation Overlays */}
      {mode === 'sketch' && annotations && annotations.map((ann) => (
        <div
          key={ann.id}
          id={`ann-overlay-${ann.id}`}
          className="absolute pointer-events-auto bg-slate-950/95 border border-emerald-500/50 hover:border-emerald-400 rounded-md px-2 py-1 text-[10px] text-emerald-100 font-mono shadow-lg flex items-center gap-2 -translate-x-1/2 -translate-y-1/2 transition-colors select-none z-20"
          style={{ left: '0px', top: '0px', display: 'none' }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="font-semibold tracking-wide whitespace-nowrap">{ann.text}</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onDeleteAnnotation) onDeleteAnnotation(ann.id);
            }}
            className="text-slate-500 hover:text-red-400 font-bold text-xs leading-none"
            title="Delete Annotation"
          >
            ×
          </button>
        </div>
      ))}

      {/* Annotation Placement Active Mode Prompts */}
      {activeAnnotationText && mode === 'sketch' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-amber-500 border border-amber-600 rounded-full px-4 py-2 text-xs text-slate-950 font-bold tracking-wide backdrop-blur-md shadow-xl flex items-center gap-2 pointer-events-none animate-pulse z-30 shadow-amber-500/20">
          <MousePointerClick className="w-4 h-4 text-slate-950 animate-bounce" />
          <span>Click on the sketch to place label: "{activeAnnotationText}"</span>
        </div>
      )}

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
        <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 text-[11px] font-mono text-slate-400 backdrop-blur flex flex-col gap-1 w-36 pointer-events-auto relative overflow-hidden">
          <div className="flex justify-between">
            <span>Grid X:</span>
            <span className="text-white font-semibold">{coords.x.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>Grid Y:</span>
            <span className="text-white font-semibold">{coords.z.toFixed(2)}</span>
          </div>
          {isSnappedState && (
            <div className="mt-1 flex items-center justify-center gap-1 text-[9px] bg-amber-500/10 border border-amber-500/30 rounded py-0.5 text-amber-400 font-bold animate-pulse uppercase tracking-wider">
              <Magnet className="w-2.5 h-2.5 text-amber-500" />
              MAGNET SNAPPED
            </div>
          )}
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

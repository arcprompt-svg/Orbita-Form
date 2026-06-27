import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { Point2D } from "../types";

/**
 * Exports a Three.js Mesh into an STL file format and triggers a browser download.
 */
export function exportMeshToSTL(points: Point2D[], parameters: any) {
  if (points.length < 3) return;

  try {
    // Reconstruct mesh temporarily to parse with STLExporter
    const shape = new THREE.Shape();
    shape.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i].x, points[i].y);
    }
    shape.closePath();

    let geometry: THREE.BufferGeometry;

    if (parameters.revolve) {
      const revolvePoints = points.map(p => new THREE.Vector2(Math.max(0.1, p.x), p.y));
      geometry = new THREE.LatheGeometry(revolvePoints, 40, 0, (parameters.revolveAngle / 360) * Math.PI * 2);
      geometry.rotateX(-Math.PI / 2);
    } else {
      geometry = new THREE.ExtrudeGeometry(shape, {
        depth: parameters.extrusionDepth,
        bevelEnabled: parameters.bevelEnabled,
        bevelThickness: parameters.bevelThickness,
        bevelSize: parameters.bevelSize,
        bevelSegments: parameters.bevelSegments,
        steps: 1,
      });
      geometry.center();
    }

    geometry.scale(parameters.scaleX, parameters.scaleY, parameters.scaleZ);

    const material = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(geometry, material);

    const exporter = new STLExporter();
    // Parse to ASCII STL
    const stlString = exporter.parse(mesh, { binary: false });

    // Trigger download
    const blob = new Blob([stlString], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orbita_form_${parameters.revolve ? "revolved" : "extruded"}.stl`;
    link.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Failed to export STL", error);
    alert("Could not export STL file. Please verify geometry profile is correct.");
  }
}

/**
 * Exports the 2D sketch points profile as an SVG path format and triggers a download.
 */
export function exportPointsToSVG(points: Point2D[]) {
  if (points.length < 2) return;

  // Compute bounding box to scale viewbox properly
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs) - 5;
  const maxX = Math.max(...xs) + 5;
  const minY = Math.min(...ys) - 5;
  const maxY = Math.max(...ys) + 5;
  const width = Math.max(20, maxX - minX);
  const height = Math.max(20, maxY - minY);

  // Map coordinate points to standard screen coords (inverting Y plane coordinates)
  const pathD = points
    .map((p, idx) => {
      const command = idx === 0 ? "M" : "L";
      return `${command} ${(p.x - minX).toFixed(2)} ${(p.y - minY).toFixed(2)}`;
    })
    .join(" ") + " Z";

  const svgContent = `<?xml version="1.0" encoding="utf-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width.toFixed(2)} ${height.toFixed(2)}" width="${(width * 10).toFixed(0)}" height="${(height * 10).toFixed(0)}">
  <rect width="100%" height="100%" fill="#0a0c10" />
  <grid>
    <path d="M 0 0" fill="none" stroke="#1e293b" stroke-width="0.1" />
  </grid>
  <path d="${pathD}" fill="#1e3a8a" fill-opacity="0.3" stroke="#3b82f6" stroke-width="0.5" stroke-linejoin="round" stroke-linecap="round" />
  <!-- Vertex markers -->
  ${points
    .map(
      (p) =>
        `<circle cx="${(p.x - minX).toFixed(2)}" cy="${(p.y - minY).toFixed(2)}" r="0.4" fill="#60a5fa" stroke="#ffffff" stroke-width="0.1" />`
    )
    .join("\n  ")}
</svg>`;

  const blob = new Blob([svgContent], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "orbita_sketch_draft.svg";
  link.click();
  URL.revokeObjectURL(url);
}

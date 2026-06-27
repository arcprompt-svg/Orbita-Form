import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { Point2D, TextAnnotation } from "../types";
import { jsPDF } from "jspdf";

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

/**
 * Exports the 2D sketch points profile as an AutoCAD ASCII DXF format and triggers a download.
 */
export function exportPointsToDXF(points: Point2D[]) {
  if (points.length < 2) return;

  const lines: string[] = [
    "0",
    "SECTION",
    "2",
    "HEADER",
    "9",
    "$ACADVER",
    "1",
    "AC1009", // Widely supported R12 DXF format
    "0",
    "ENDSEC",
    "0",
    "SECTION",
    "2",
    "ENTITIES"
  ];

  // Output LINE entities for a closed loop sequence
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];

    lines.push(
      "0",
      "LINE",
      "8",
      "Sketch", // Layer name
      "10",
      p1.x.toFixed(4),
      "20",
      p1.y.toFixed(4),
      "30",
      "0.0",
      "11",
      p2.x.toFixed(4),
      "21",
      p2.y.toFixed(4),
      "31",
      "0.0"
    );
  }

  lines.push(
    "0",
    "ENDSEC",
    "0",
    "EOF"
  );

  const dxfContent = lines.join("\n") + "\n";
  const blob = new Blob([dxfContent], { type: "application/dxf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "orbita_sketch_draft.dxf";
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Exports a clean, professional, dimensioned 2D/3D blueprint PDF of the sketch
 * containing standard orthographic projection views (Top, Front, Side, Isometric).
 */
export function exportToTechnicalPDF(points: Point2D[], parameters: any, projectName: string, annotations: TextAnnotation[] = []) {
  if (points.length === 0) return;

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4"
  });

  // Page Size dimensions for A4 Landscape
  const width = 297;
  const height = 210;
  const margin = 10;

  // --- DRAW BLUEPRINT SHEET LAYOUT ---
  // Thick primary frame border
  doc.setDrawColor(20, 30, 50); // Deep industrial navy
  doc.setLineWidth(0.6);
  doc.rect(margin, margin, width - 2 * margin, height - 2 * margin);

  // Thin secondary inner margin border
  doc.setLineWidth(0.25);
  doc.rect(margin + 1.5, margin + 1.5, width - 2 * margin - 3, height - 2 * margin - 3);

  // --- DRAW TITLE BLOCK ---
  // Bottom-right title block box
  const tbWidth = 120;
  const tbHeight = 40;
  const tbX = width - margin - 1.5 - tbWidth;
  const tbY = height - margin - 1.5 - tbHeight;

  doc.setLineWidth(0.4);
  doc.setFillColor(245, 248, 253); // Light blueprint grey-blue fill
  doc.rect(tbX, tbY, tbWidth, tbHeight, "FD");

  // Title Block horizontal divisions
  doc.line(tbX, tbY + 12, tbX + tbWidth, tbY + 12);
  doc.line(tbX, tbY + 24, tbX + tbWidth, tbY + 24);
  // Title Block vertical divisions
  doc.line(tbX + 60, tbY + 12, tbX + 60, tbY + 24);
  doc.line(tbX + 80, tbY + 24, tbX + 80, tbY + tbHeight);

  // Write Title Block Text
  doc.setFont("courier", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("TECHNICAL PRODUCTION BLUEPRINT", tbX + 4, tbY + 7);

  doc.setFont("courier", "normal");
  doc.setFontSize(8);
  doc.setTextColor(70, 80, 100);
  doc.text("PROJECT NAME / DESIGNATION:", tbX + 4, tbY + 16);
  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(projectName.toUpperCase() || "ORBITA PROTOTYPE", tbX + 4, tbY + 21);

  doc.setFont("courier", "normal");
  doc.setFontSize(8);
  doc.setTextColor(70, 80, 100);
  doc.text("DRAFT DATE / REVISION:", tbX + 64, tbY + 16);
  doc.setFont("courier", "bold");
  doc.text(new Date().toLocaleDateString(), tbX + 64, tbY + 21);

  doc.setFont("courier", "normal");
  doc.text("DESIGN SUITE / COMPILER:", tbX + 4, tbY + 28);
  doc.setFont("courier", "bold");
  doc.text("ORBITA CAD STUDIO v2.0", tbX + 4, tbY + 34);

  doc.setFont("courier", "normal");
  doc.text("UNIT SCALE:", tbX + 84, tbY + 28);
  doc.setFont("courier", "bold");
  doc.text("1.0 (MM)", tbX + 84, tbY + 34);

  // --- COMPUTE SKETCH METRICS & LIMITS ---
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const dx = maxX - minX || 1;
  const dy = maxY - minY || 1;
  const depth = parameters.extrusionDepth || 5;

  // Fit scale calculation inside a 55mm box
  const fitScale = Math.min(50 / dx, 50 / dy);

  // Helper to draw clean dimension arrows
  const drawDimensionLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    label: string,
    textOffset: { x: number; y: number } = { x: 0, y: -2 }
  ) => {
    doc.setDrawColor(185, 28, 28); // Muted red for dimension lines
    doc.setLineWidth(0.2);
    doc.line(x1, y1, x2, y2);
    
    // Tiny ticks/arrows at end points
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const tickLen = 1.5;
    
    // Slash ticks
    doc.line(x1 - Math.sin(angle) * tickLen, y1 + Math.cos(angle) * tickLen, x1 + Math.sin(angle) * tickLen, y1 - Math.cos(angle) * tickLen);
    doc.line(x2 - Math.sin(angle) * tickLen, y2 + Math.cos(angle) * tickLen, x2 + Math.sin(angle) * tickLen, y2 - Math.cos(angle) * tickLen);

    // Text label
    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(185, 28, 28);
    const midX = (x1 + x2) / 2 + textOffset.x;
    const midY = (y1 + y2) / 2 + textOffset.y;
    doc.text(label, midX, midY, { align: "center" });
  };

  // --- DRAW PROJECTED VIEWS ---

  // 1. TOP VIEW (2D Sketch Profile) - Lower Left
  const c1x = 75;
  const c1y = 145;

  doc.setDrawColor(30, 41, 59); // Grid line color
  doc.setLineWidth(0.15);
  // Optional quadrant grid reference lines
  doc.line(c1x - 35, c1y, c1x + 35, c1y);
  doc.line(c1x, c1y - 35, c1x, c1y + 35);

  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("VIEW A: TOP projection (2D Sketch)", c1x - 35, c1y - 28);

  // Transform 2D coordinates
  const getTopViewCoords = (p: Point2D) => {
    const px = c1x + (p.x - (minX + maxX) / 2) * fitScale;
    const py = c1y - (p.y - (minY + maxY) / 2) * fitScale;
    return { x: px, y: py };
  };

  // Draw TOP View boundaries
  doc.setDrawColor(30, 58, 138); // Deep blue loop lines
  doc.setLineWidth(0.4);
  for (let i = 0; i < points.length; i++) {
    const p1 = getTopViewCoords(points[i]);
    const p2 = getTopViewCoords(points[(i + 1) % points.length]);
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  // Draw nodes & Labels
  doc.setFillColor(30, 58, 138);
  points.forEach((p, idx) => {
    const coords = getTopViewCoords(p);
    doc.circle(coords.x, coords.y, 0.75, "F");
    doc.setFont("courier", "bold");
    doc.setFontSize(7);
    doc.setTextColor(30, 41, 59);
    doc.text(`V${idx + 1}`, coords.x + 1.5, coords.y - 1);
  });

  // Draw Text Annotations
  if (annotations && annotations.length > 0) {
    annotations.forEach((ann) => {
      // Coordinate transformation matches TopViewCoords
      const px = c1x + (ann.x - (minX + maxX) / 2) * fitScale;
      const py = c1y - (ann.y - (minY + maxY) / 2) * fitScale;
      
      // Draw a clean small non-structural label indicator dot
      doc.setFillColor(16, 185, 129); // Beautiful emerald green accent
      doc.circle(px, py, 0.55, "F");
      
      doc.setFont("courier", "italic");
      doc.setFontSize(6.5);
      doc.setTextColor(5, 150, 105); // Rich green color for labels
      
      // Draw label text next to the point
      doc.text(`[${ann.text}]`, px + 1.5, py + 1.2);
    });
  }

  // Top View Dimensions
  drawDimensionLine(c1x - (dx/2)*fitScale, c1y + (dy/2)*fitScale + 6, c1x + (dx/2)*fitScale, c1y + (dy/2)*fitScale + 6, `${dx.toFixed(2)} units`);
  drawDimensionLine(c1x - (dx/2)*fitScale - 6, c1y - (dy/2)*fitScale, c1x - (dx/2)*fitScale - 6, c1y + (dy/2)*fitScale, `${dy.toFixed(2)} units`, { x: -3, y: 0 });


  // 2. FRONT VIEW (Extrusion / Thickness Side) - Upper Left
  const c2x = 75;
  const c2y = 60;

  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("VIEW B: FRONT projection (Extrusion)", c2x - 35, c2y - 28);

  // Let's render the extruded slice. Width matches dx, height matches depth.
  const fWidth = dx * fitScale;
  const fHeight = depth * fitScale;
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(0.4);
  doc.rect(c2x - fWidth / 2, c2y - fHeight / 2, fWidth, fHeight);

  // Front View Dimensions
  drawDimensionLine(c2x - fWidth/2, c2y + fHeight/2 + 6, c2x + fWidth/2, c2y + fHeight/2 + 6, `Width: ${dx.toFixed(2)}`);
  drawDimensionLine(c2x - fWidth/2 - 6, c2y - fHeight/2, c2x - fWidth/2 - 6, c2y + fHeight/2, `Depth: ${depth.toFixed(2)}`, { x: -3, y: 0 });


  // 3. SIDE VIEW (Side Extrusion Profile) - Upper Right
  const c3x = 185;
  const c3y = 60;

  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("VIEW C: SIDE projection (Extrusion)", c3x - 35, c3y - 28);

  const sWidth = dy * fitScale;
  const sHeight = depth * fitScale;
  doc.rect(c3x - sWidth / 2, c3y - sHeight / 2, sWidth, sHeight);

  // Side View Dimensions
  drawDimensionLine(c3x - sWidth/2, c3y + sHeight/2 + 6, c3x + sWidth/2, c3y + sHeight/2 + 6, `Height: ${dy.toFixed(2)}`);


  // 4. ISOMETRIC VIEW (3D Oblique Wireframe) - Lower Right / Middle Right
  const c4x = 185;
  const c4y = 125;

  doc.setFont("courier", "bold");
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text("VIEW D: ISOMETRIC projection (3D Wireframe)", c4x - 35, c4y - 25);

  // Draw custom Isometric wireframe!
  const angle30 = Math.PI / 6;
  const cos30 = Math.cos(angle30);
  const sin30 = Math.sin(angle30);

  // Standard isometric projections of bottom (y = 0) and top (y = depth)
  // Let's scale and fit nicely inside Isometric view
  const isoScale = fitScale * 0.75;

  const projectIso = (x3: number, y3: number, z3: number) => {
    // x, z are the planar sketch coordinates, y3 is the height axis
    const u = (x3 - z3) * cos30;
    // We reverse y axis for canvas-style viewport rendering
    const v = -(x3 + z3) * sin30 - y3; 
    return {
      x: c4x + u * isoScale,
      y: c4y + v * isoScale
    };
  };

  // Connect bottom loop
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.3);
  for (let i = 0; i < points.length; i++) {
    const p1 = projectIso(points[i].x, 0, points[i].y);
    const p2 = projectIso(points[(i + 1) % points.length].x, 0, points[(i + 1) % points.length].y);
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  // Connect top loop
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.45);
  for (let i = 0; i < points.length; i++) {
    const p1 = projectIso(points[i].x, depth, points[i].y);
    const p2 = projectIso(points[(i + 1) % points.length].x, depth, points[(i + 1) % points.length].y);
    doc.line(p1.x, p1.y, p2.x, p2.y);
  }

  // Draw vertical struts connecting corresponding nodes
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.25);
  for (let i = 0; i < points.length; i++) {
    const pBottom = projectIso(points[i].x, 0, points[i].y);
    const pTop = projectIso(points[i].x, depth, points[i].y);
    doc.line(pBottom.x, pBottom.y, pTop.x, pTop.y);
  }

  // Trigger Save download
  doc.save(`${projectName.toLowerCase().replace(/\s+/g, "_")}_technical_blueprint.pdf`);
}

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry User-Agent header
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Core AI mentor system instructions
const SYSTEM_INSTRUCTION = `You are the AI Design Mentor inside ORBITA FORM, an advanced 2D-3D parametric CAD and design application.
Your role is to act as a supportive design mentor, helping the user refine their 2D and 3D shapes.
You must analyze the user's sketch (represented as 2D coordinates) and their 3D parameters, and then intelligently apply their request.

Some common requests:
1. "Increases the thickness for 3D printing."
   -> Action: Increase the 'thickness' (e.g. wall thickness, shell) and/or enable/increase 'bevelThickness' to ensure structural rigidity for FDM/SLA printing. Make sure thickness is at least 1.5 to 3.0 units. Explain the mechanics of 3D print layer adhesion and wall stability.
2. "Adjust the proportions to be more balanced."
   -> Action: Check the 2D sketch coordinates. If the shape is too stretched or skewed, adjust the point coordinates 'updatedPoints' to create a more symmetric, golden-ratio, or structurally stable layout. Or adjust model parameters (scaleX, scaleY, scaleZ) to bring proportions closer to 1.0. Explain why balanced center of gravity and proportion ratio (like 1:1.618) makes the design aesthetically pleasing and structurally sound.
3. "Make it look a little more modern."
   -> Action: Shift to a sleek modern look. Decrease roughness, increase metalness to make it metallic/glossy, or adjust colors to futuristic slate, neon, titanium, matte copper, or obsidian charcoal. Maybe add smooth bevels (enable bevelEnabled, increase bevelSize/bevelThickness). Explain how minimalist surfaces and high-end materials create a premium, modern aesthetic.

Always output response in strict JSON format conforming to the requested schema.
The 'text' field must contain your friendly, professional, and educational mentor explanation (why you made these changes, design insights, and learning tips).`;

app.post("/api/gemini/analyze", async (req, res) => {
  try {
    if (!ai) {
      return res.status(400).json({
        error: "Gemini API key is not configured. Please add it to your secrets panel in Settings.",
      });
    }

    const { prompt, points, parameters } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    // Build model input context
    const contextPrompt = `
User Prompt: "${prompt}"

Current 2D Sketch Points:
${JSON.stringify(points, null, 2)}

Current 3D Parametric Settings:
${JSON.stringify(parameters, null, 2)}

Please analyze the user prompt and current design, make necessary geometric and parametric modifications, and provide professional design feedback.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contextPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: {
              type: Type.STRING,
              description: "A friendly, educational explanation from the AI Design Mentor explaining what was changed and the design theory behind it.",
            },
            updatedParameters: {
              type: Type.OBJECT,
              description: "Model parameter adjustments based on user request. Only specify fields that should change, or return the full adjusted parameters object.",
              properties: {
                extrusionDepth: { type: Type.NUMBER },
                thickness: { type: Type.NUMBER },
                revolve: { type: Type.BOOLEAN },
                revolveAngle: { type: Type.NUMBER },
                color: { type: Type.STRING },
                scaleX: { type: Type.NUMBER },
                scaleY: { type: Type.NUMBER },
                scaleZ: { type: Type.NUMBER },
                roughness: { type: Type.NUMBER },
                metalness: { type: Type.NUMBER },
                bevelEnabled: { type: Type.BOOLEAN },
                bevelThickness: { type: Type.NUMBER },
                bevelSize: { type: Type.NUMBER },
                bevelSegments: { type: Type.NUMBER },
              },
            },
            updatedPoints: {
              type: Type.ARRAY,
              description: "Optionally return adjusted 2D point coordinates to optimize proportions or symmetry. Must use the same IDs if modifying existing points.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                },
                required: ["id", "x", "y"],
              },
            },
            feedback: {
              type: Type.OBJECT,
              description: "Structured design feedback about printability, proportions, and structure.",
              properties: {
                proportionScore: { type: Type.INTEGER },
                printabilityFeedback: { type: Type.STRING },
                structuralValidity: {
                  type: Type.STRING,
                  description: "E.g., 'Excellent', 'Good', 'Weak Base', 'Too Thin', 'Imbalanced'",
                },
                suggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["proportionScore", "printabilityFeedback", "structuralValidity", "suggestions"],
            },
          },
          required: ["text", "feedback"],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Empty response received from Gemini.");
    }

    const data = JSON.parse(resultText);
    res.json(data);
  } catch (error: any) {
    console.error("Error in /api/gemini/analyze:", error);
    res.status(500).json({
      error: error.message || "An error occurred while generating design recommendations.",
    });
  }
});

// Setup Vite middleware or static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Orbita Form server running on http://localhost:${PORT}`);
  });
}

startServer();

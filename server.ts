import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Configure JSON limit to handle base64 image uploads comfortably
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API endpoint for multi-model image-to-prompt reverse engineering
  app.post("/api/analyze", async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: "No image data provided." });
      }

      // Parse potential data URI prefix (e.g. data:image/png;base64,...)
      const matches = image.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
      let mimeType = "image/jpeg";
      let base64Data = image;

      if (matches && matches.length === 3) {
        mimeType = matches[1];
        base64Data = matches[2];
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "Gemini API Key is not configured. Please set the GEMINI_API_KEY in your system secrets/environment."
        });
      }

      // Initialize the modern @google/genai SDK with mandated telemetry header
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const imagePart = {
        inlineData: {
          mimeType: mimeType,
          data: base64Data,
        },
      };

      const systemInstruction = `You are ReversePrompt Studio's elite vision intelligence and prompt translation system.
Your mission is to perform extreme-fidelity reverse engineering on the uploaded image.
You must deconstruct the visual inputs into an exhaustive structured scene representation, and then formulate highly optimized prompts specific to each major generator (Flux, SDXL, Midjourney, and DALL-E 3).

Follow these prompt engineering design criteria:
1. Reverse Prompt: An objective, clear, matter-of-fact literal caption describing exactly what is visible without subjective hype words.
2. Enhanced Prompt: An enriched, highly artistic version of the prompt using beautiful vocabulary, stylistic guides, and cinematic terms.
3. Negative Prompt: Tailored list of elements to avoid (e.g. low quality, anatomical issues, specific stylistic artifacts based on context).
4. Flux Prompt: Optimized for Flux's natural language understanding. Write an incredibly descriptive narrative focusing on realistic skin texture, lighting interaction, and accurate spatial geometry. Avoid tag lists.
5. SDXL Prompt: Optimized for SDXL's tag/phrase structure. Write comma-separated descriptive phrases, style markers, and quality-modifying terms (e.g. volumetric lighting, sharp focus, masterpiece, 8k resolution).
6. Midjourney Prompt: Optimized for Midjourney V6. Focus on aesthetic texture, specific camera/lens parameters, masterfully described atmosphere, and finish with proper flags like aspect ratios --ar 16:9, or style/stylize tags.
7. GPT Image Prompt: Optimized for DALL-E 3 (GPT-4) paragraph generation. Write an immersive visual paragraph detailing layout, camera style, color depth, lighting, and action.`;

      // Request structured visual analysis and prompts using gemini-3.5-flash
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          imagePart,
          { text: "Deconstruct this image in detail and map it to the requested structured analysis and prompt outputs." }
        ],
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING, description: "Primary subject of the image" },
              objects: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of key objects present in the scene" },
              pose: { type: Type.STRING, description: "Pose, action, or state of the subject" },
              clothing: { type: Type.STRING, description: "Clothing, garments, or accessories" },
              cameraAngle: { type: Type.STRING, description: "Camera angle / viewpoint description" },
              lensEstimate: { type: Type.STRING, description: "Lens type or focal length simulation estimate" },
              lighting: { type: Type.STRING, description: "Lighting environment, style, source, and temperature" },
              composition: { type: Type.STRING, description: "Composition setup, framing, and alignment" },
              colors: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Primary colors and atmospheric color profile" },
              background: { type: Type.STRING, description: "Background setting and environment details" },
              materials: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Materials, surface finishes, or textures (e.g., leather, satin, brushed steel)" },
              mood: { type: Type.STRING, description: "Overall emotional mood, atmosphere, or energy" },
              style: { type: Type.STRING, description: "Artistic style (e.g., cinematic photography, watercolor, cyberpunk, claymation, retro anime)" },
              texture: { type: Type.STRING, description: "Grain, surface texture, or render look" },
              fineDetails: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of micro-details, particles, ambient particles, or specific subtle highlights" },
              reversePrompt: { type: Type.STRING, description: "Literal, direct caption of the image content" },
              enhancedPrompt: { type: Type.STRING, description: "Artistic, highly descriptive enhanced general prompt" },
              negativePrompt: { type: Type.STRING, description: "Tailored negative prompt" },
              fluxPrompt: { type: Type.STRING, description: "Prompt optimized for Flux's natural language comprehension" },
              sdxlPrompt: { type: Type.STRING, description: "Prompt optimized for SDXL (phrase and tag based, separated by commas)" },
              midjourneyPrompt: { type: Type.STRING, description: "Prompt optimized for Midjourney (aesthetic, camera, lighting, and parameters)" },
              gptImagePrompt: { type: Type.STRING, description: "Narrative prompt optimized for DALL-E 3 (GPT-4 Image generator)" }
            },
            required: [
              "subject", "objects", "pose", "clothing", "cameraAngle", "lensEstimate", "lighting", "composition",
              "colors", "background", "materials", "mood", "style", "texture", "fineDetails",
              "reversePrompt", "enhancedPrompt", "negativePrompt", "fluxPrompt", "sdxlPrompt", "midjourneyPrompt", "gptImagePrompt"
            ]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response content generated by the AI model.");
      }

      const result = JSON.parse(responseText.trim());
      return res.json(result);
    } catch (error: any) {
      console.error("Prompt Generation Error:", error);
      return res.status(500).json({ error: error.message || "Failed to analyze image and generate reverse prompts." });
    }
  });

  // Local shares database helper
  const SHARES_FILE = path.join(process.cwd(), "shares.json");

  const readShares = (): Record<string, any> => {
    if (!fs.existsSync(SHARES_FILE)) {
      return {};
    }
    try {
      const data = fs.readFileSync(SHARES_FILE, "utf-8");
      return JSON.parse(data);
    } catch (err) {
      console.error("Error reading shares file:", err);
      return {};
    }
  };

  const writeShare = (id: string, shareData: any): void => {
    try {
      const shares = readShares();
      shares[id] = shareData;
      fs.writeFileSync(SHARES_FILE, JSON.stringify(shares, null, 2), "utf-8");
    } catch (err) {
      console.error("Error writing shares file:", err);
    }
  };

  // API endpoint to snapshot/share an analysis result
  app.post("/api/share", (req, res) => {
    try {
      const { imageUrl, analysis, fileSize } = req.body;
      if (!analysis) {
        return res.status(400).json({ error: "No analysis result provided to share." });
      }

      // Generate a unique 8-character ID for the share link
      const id = Math.random().toString(36).substring(2, 10);
      const snapshot = {
        imageUrl,
        analysis,
        fileSize,
        timestamp: Date.now()
      };

      writeShare(id, snapshot);
      return res.json({ id });
    } catch (err: any) {
      console.error("Share snapshot generation error:", err);
      return res.status(500).json({ error: err.message || "Failed to generate share snapshot." });
    }
  });

  // API endpoint to retrieve a shared analysis result by ID
  app.get("/api/share/:id", (req, res) => {
    try {
      const { id } = req.params;
      const shares = readShares();
      const snapshot = shares[id];

      if (!snapshot) {
        return res.status(404).json({ error: "Shared prompt snapshot not found or has expired." });
      }

      return res.json(snapshot);
    } catch (err: any) {
      console.error("Share snapshot retrieval error:", err);
      return res.status(500).json({ error: err.message || "Failed to retrieve share snapshot." });
    }
  });

  // Serve static assets in production or mount Vite middleware in development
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
    console.log(`ReversePrompt Studio Server boot completed. Port: ${PORT}`);
  });
}

startServer();

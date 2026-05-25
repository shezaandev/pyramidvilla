import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Use JSON middleware
  app.use(express.json());

  // Cloudinary Deletion API Route (Server-side keeping keys hidden)
  app.post("/api/cloudinary/delete", async (req, res) => {
    try {
      const { publicId } = req.body;
      if (!publicId) {
        res.status(400).json({ error: "Missing publicId parameter in request body" });
        return;
      }

      // Lazy initialization of Cloudinary client to prevent startup crash if keys are undefined
      const cloudName = process.env.VITE_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;

      if (!cloudName || !apiKey || !apiSecret) {
        console.error("Cloudinary credentials are not fully configured in environment.");
        res.status(500).json({ 
          error: "Cloudinary server deletion is unconfigured. Missing CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET" 
        });
        return;
      }

      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true
      });

      console.log(`Attempting Cloudinary destruction for: ${publicId}`);
      const result = await cloudinary.uploader.destroy(publicId);
      
      console.log(`Cloudinary API response:`, result);
      res.json({ success: true, result });
    } catch (err) {
      console.error("Cloudinary deletion failed on server:", err);
      res.status(500).json({ 
        error: "Failed to delete image from Cloudinary on server side", 
        details: err instanceof Error ? err.message : String(err) 
      });
    }
  });

  // Health check API
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite development vs production asset serving middleware
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode serving static dist files...");
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve static frontend assets
    app.use(express.static(distPath));
    
    // Fallback all SPA routes to index.html
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Pyramid Villa Full-Stack Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal error starting server:", err);
  process.exit(1);
});

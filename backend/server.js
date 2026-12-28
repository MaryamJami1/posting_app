// server.js
// The entry point of the backend: creates the Express app,
// sets up middleware, connects to MongoDB and starts the server.

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import multer from "multer";
import postRoutes from "./routes/postRoutes.js";

// Load variables from .env into process.env
dotenv.config({ quiet: true });

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// ---------- Middleware ----------

// Allow the frontend to call this API from a different port (e.g. Live Server on 5500).
// Not needed when the page is opened from http://localhost:5000 itself.
app.use(cors());

// Read JSON bodies: req.body becomes a JS object
app.use(express.json());

// Serve uploaded images: backend/uploads/abc.jpg -> http://localhost:5000/uploads/abc.jpg
// (import.meta.dirname is the ES module version of __dirname)
app.use("/uploads", express.static(path.join(import.meta.dirname, "uploads")));

// Serve the frontend (index.html, style.css, script.js) at http://localhost:5000/
app.use(express.static(path.join(import.meta.dirname, "..", "frontend")));

// ---------- Routes ----------

// Simple test route to check the server is running
app.get("/health", (req, res) => {
  res.json({ message: "PostBook API is running" });
});

// All post APIs live in routes/postRoutes.js and start with /posts
app.use("/posts", postRoutes);

// ---------- 404 handler ----------
// Runs when no route above matched
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// ---------- Error handler ----------
// Express sends any error here (it must have 4 parameters)
app.use((err, req, res, next) => {
  // Upload problems: file too large, or not an image
  if (err instanceof multer.MulterError || err.message === "Only image files are allowed") {
    return res.status(400).json({ message: err.message });
  }

  // Data that doesn't match the Post schema
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }

  // Broken JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  // Anything else is a server problem
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server" });
});

// ---------- Connect to MongoDB, then start the server ----------
if (!MONGO_URI) {
  console.error("MONGO_URI is missing. Add it to backend/.env (see .env.example).");
  process.exit(1);
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });

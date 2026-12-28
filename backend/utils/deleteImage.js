// utils/deleteImage.js
// Removes an uploaded image file from the backend/uploads folder.
// Used when a post is deleted or its image is replaced,
// so old files don't pile up forever.

import fs from "fs/promises";
import path from "path";

const uploadsFolder = path.join(import.meta.dirname, "..", "uploads");

// imagePath looks like "/uploads/1734790000000-123.jpg"
async function deleteImage(imagePath) {
  if (!imagePath) return;

  // path.basename keeps only the file name, so nothing outside "uploads" can be deleted
  const filePath = path.join(uploadsFolder, path.basename(imagePath));

  try {
    await fs.unlink(filePath);
  } catch (error) {
    // If the file is already gone, that's fine. Log anything else.
    if (error.code !== "ENOENT") {
      console.error("Could not delete image:", error.message);
    }
  }
}

export default deleteImage;

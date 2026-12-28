// middleware/upload.js
// Multer setup: handles image files sent from the frontend (multipart/form-data)
// and saves them inside the backend/uploads folder.

import multer from "multer";
import path from "path";

// In ES modules there is no __dirname, so we use import.meta.dirname (Node 20.11+)
const uploadsFolder = path.join(import.meta.dirname, "..", "uploads");

// 1. Where and under what name the file is saved
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsFolder);
  },
  filename: (req, file, cb) => {
    // Example: 1734790000000-123456789.jpg  (unique, so files never overwrite each other)
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, uniqueName + extension);
  }
});

// 2. Only accept image files.
// The extension is checked too: a file named "page.html" sent with an image
// mimetype would otherwise be served as a real web page from /uploads.
const imageExtensions = [".jpg", ".jpeg", ".jfif", ".png", ".gif", ".webp", ".avif", ".bmp"];

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (file.mimetype.startsWith("image/") && imageExtensions.includes(extension)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

// 3. Put it together, with a 5 MB size limit
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

// Used in Phase 3 like: router.post("/", upload.single("image"), ...)
export default upload;

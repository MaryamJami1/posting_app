// routes/postRoutes.js
// Connects each URL + HTTP method to its controller function.
// This router is mounted at "/posts" in server.js,
// so "/" here means "/posts" and "/:id" means "/posts/:id".

import express from "express";
import upload from "../middleware/upload.js";
import validateId from "../middleware/validateId.js";
import {
  createPost,
  getAllPosts,
  getPostById,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  addComment
} from "../controllers/postController.js";

const router = express.Router();

// upload.single("image") reads one file from the form field named "image"
router.post("/", upload.single("image"), createPost);
router.get("/", getAllPosts);

router.get("/:id", validateId, getPostById);
router.put("/:id", validateId, upload.single("image"), updatePost);
router.delete("/:id", validateId, deletePost);

router.put("/:id/like", validateId, likePost);
router.put("/:id/unlike", validateId, unlikePost);

router.post("/:id/comments", validateId, addComment);

export default router;

// controllers/postController.js
// The actual logic for every /posts API.
// Each function receives (req, res) and sends back a JSON response.
//
// Note: we use Express 5, which automatically sends errors thrown inside
// async functions to the error handler in server.js. So no try/catch is
// needed for unexpected database errors.

import Post from "../models/Post.js";
import deleteImage from "../utils/deleteImage.js";

// Turns an uploaded file into the path we store in MongoDB
function imagePathFromFile(file) {
  return file ? "/uploads/" + file.filename : "";
}

// ---------- POST /posts ----------
// Body (form-data): text, userName (optional), image (optional file)
export async function createPost(req, res) {
  const text = (req.body?.text || "").trim();
  const userName = (req.body?.userName || "").trim() || "Guest";
  const image = imagePathFromFile(req.file);

  // A post needs at least some text or an image
  if (!text && !image) {
    return res.status(400).json({ message: "Post must have text or an image" });
  }

  const post = await Post.create({ userName, text, image });
  res.status(201).json(post);
}

// ---------- GET /posts ----------
export async function getAllPosts(req, res) {
  // createdAt: -1  => newest first
  const posts = await Post.find().sort({ createdAt: -1 });
  res.json(posts);
}

// ---------- GET /posts/:id ----------
export async function getPostById(req, res) {
  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  res.json(post);
}

// ---------- PUT /posts/:id ----------
// Body (form-data): text (optional), image (optional file to replace the old one)
export async function updatePost(req, res) {
  const post = await Post.findById(req.params.id);

  if (!post) {
    // A new image may already have been saved by Multer: remove it
    await deleteImage(imagePathFromFile(req.file));
    return res.status(404).json({ message: "Post not found" });
  }

  const oldImage = post.image;

  // Only change the text if it was sent
  if (req.body?.text !== undefined) {
    post.text = req.body.text.trim();
  }

  // Replace the image if a new one was uploaded
  if (req.file) {
    post.image = imagePathFromFile(req.file);
  }

  if (!post.text && !post.image) {
    await deleteImage(imagePathFromFile(req.file));
    return res.status(400).json({ message: "Post must have text or an image" });
  }

  await post.save();

  // Delete the old file only after the new data is safely saved
  if (req.file && oldImage) {
    await deleteImage(oldImage);
  }

  res.json(post);
}

// ---------- DELETE /posts/:id ----------
export async function deletePost(req, res) {
  const post = await Post.findByIdAndDelete(req.params.id);

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  await deleteImage(post.image);
  res.json({ message: "Post deleted", id: post._id });
}

// ---------- PUT /posts/:id/like ----------
export async function likePost(req, res) {
  // $inc adds 1 directly in the database (safe even if two people like at once)
  const post = await Post.findByIdAndUpdate(
    req.params.id,
    { $inc: { likes: 1 } },
    { returnDocument: "after" } // return the updated post
  );

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  res.json(post);
}

// ---------- PUT /posts/:id/unlike ----------
export async function unlikePost(req, res) {
  // Only subtract when likes > 0, so likes can never become negative
  const post = await Post.findOneAndUpdate(
    { _id: req.params.id, likes: { $gt: 0 } },
    { $inc: { likes: -1 } },
    { returnDocument: "after" }
  );

  if (post) {
    return res.json(post);
  }

  // Nothing was updated: either the post doesn't exist, or likes is already 0
  const existingPost = await Post.findById(req.params.id);

  if (!existingPost) {
    return res.status(404).json({ message: "Post not found" });
  }

  res.json(existingPost); // likes stays at 0
}

// ---------- POST /posts/:id/comments ----------
// Body (JSON): { "text": "Nice!", "userName": "Ali" }
export async function addComment(req, res) {
  const text = (req.body?.text || "").trim();
  const userName = (req.body?.userName || "").trim() || "Guest";

  if (!text) {
    return res.status(400).json({ message: "Comment text is required" });
  }

  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }

  post.comments.push({ userName, text });
  await post.save();

  // Send back the whole post so the frontend can redraw it
  res.status(201).json(post);
}

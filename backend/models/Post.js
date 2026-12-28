// models/Post.js
// Describes what a "post" looks like in MongoDB.
// Mongoose uses this schema to validate data before saving it.

import mongoose from "mongoose";

// A single comment inside a post
const commentSchema = new mongoose.Schema({
  userName: { type: String, default: "Guest", trim: true },
  text: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now }
});
// Each comment automatically gets its own _id from Mongoose.

// The post itself
const postSchema = new mongoose.Schema({
  userName: { type: String, default: "Guest", trim: true },
  text: { type: String, default: "", trim: true },
  image: { type: String, default: "" }, // e.g. "/uploads/1734790000000-photo.jpg"
  likes: { type: Number, default: 0, min: 0 }, // can never go below 0
  comments: { type: [commentSchema], default: [] },
  createdAt: { type: Date, default: Date.now }
});

// "Post" becomes the "posts" collection in MongoDB
const Post = mongoose.model("Post", postSchema);

export default Post;

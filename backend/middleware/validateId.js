// middleware/validateId.js
// Checks that :id in the URL is a valid MongoDB ObjectId
// (24 hex characters, e.g. 6766a1f0c2b9e1a2b3c4d5e6).
// Without this, Mongoose would throw a "CastError" for ids like "abc".

import mongoose from "mongoose";

function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid post id" });
  }
  next(); // id is fine, continue to the route
}

export default validateId;

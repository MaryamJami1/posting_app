/* =========================================================
   PostBook – frontend connected to the Express + MongoDB API
   ---------------------------------------------------------
   Every post comes from the backend and looks like this:
     _id, userName, text, image, likes, comments, createdAt
   ========================================================= */

// Where the backend lives.
// - Page opened from Express (http://localhost:5000): same address, so "" is enough.
// - Page opened with Live Server or as a file: call the backend on port 5000.
const LIVE_SERVER_PORTS = ["5500", "5501"];
const API_URL =
  location.protocol === "file:" || LIVE_SERVER_PORTS.includes(location.port)
    ? "http://localhost:5000"
    : "";

// The name used for new posts and comments (no login system yet)
const CURRENT_USER = "Johny";

// Profile picture of the current user (frontend/avatar.png)
const CURRENT_USER_AVATAR = "avatar.png";

// All posts currently on the page (filled by loadPosts)
let posts = [];

// Remembers which posts this browser liked. There is no login system, so the
// ids are kept in localStorage: the button stays "Liked" after a refresh.
const likedPosts = new Set(JSON.parse(localStorage.getItem("likedPosts") || "[]"));

function saveLikedPosts() {
  localStorage.setItem("likedPosts", JSON.stringify([...likedPosts]));
}

// The image file chosen in the composer (null = no image)
let selectedImage = null;

// ---------- Grab DOM elements ----------
const postText = document.getElementById("postText");
const postImage = document.getElementById("postImage");
const imagePreview = document.getElementById("imagePreview");
const previewImg = document.getElementById("previewImg");
const removeImageBtn = document.getElementById("removeImageBtn");
const createPostBtn = document.getElementById("createPostBtn");
const postsContainer = document.getElementById("postsContainer");
const emptyState = document.getElementById("emptyState");

// ---------- Talking to the backend ----------

// Calls the API and returns the JSON answer.
// Throws an Error with a readable message if anything goes wrong.
async function apiRequest(path, options) {
  let response;
  try {
    response = await fetch(API_URL + path, options);
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data;
}

// Builds the fetch options for sending JSON
function jsonOptions(method, body) {
  return {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  };
}

// ---------- Helper functions ----------

// Prevents user text from being treated as HTML
function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// First letter of a name, used inside avatar circles
function initial(name) {
  return escapeHTML(name.trim().charAt(0).toUpperCase());
}

// Turns a date into "5m", "3h", "2d" or a date string
function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString)) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + "m";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h";
  const days = Math.floor(hours / 24);
  if (days < 7) return days + "d";
  return new Date(dateString).toLocaleDateString();
}

// What goes inside an avatar circle: the profile picture for the
// current user, the first letter of the name for everyone else
function avatarContent(name) {
  return name === CURRENT_USER
    ? `<img src="${CURRENT_USER_AVATAR}" alt="${escapeHTML(name)}">`
    : initial(name);
}

function findPost(id) {
  return posts.find((post) => post._id === id);
}

function findPostElement(id) {
  return postsContainer.querySelector(`.post[data-id="${id}"]`);
}

// ---------- Rendering ----------

// Builds the HTML for one post card
function createPostHTML(post) {
  const isLiked = likedPosts.has(post._id);

  const imageHTML = post.image
    ? // post.image is a path like "/uploads/123.jpg" on the backend
      `<img class="post-image" src="${API_URL}${post.image}" alt="Post image">`
    : "";

  const commentsHTML = post.comments
    .map(
      (comment) => `
      <div class="comment">
        <div class="avatar tiny">${avatarContent(comment.userName)}</div>
        <div class="comment-bubble">
          <strong>${escapeHTML(comment.userName)}</strong>
          ${escapeHTML(comment.text)}
        </div>
      </div>`
    )
    .join("");

  return `
    <article class="card post" data-id="${post._id}">
      <div class="post-header">
        <div class="post-author">
          <div class="avatar">${avatarContent(post.userName)}</div>
          <div>
            <h4>${escapeHTML(post.userName)}</h4>
            <small>${timeAgo(post.createdAt)} · 🌎</small>
          </div>
        </div>
        <div class="post-actions-top">
          <button class="icon-btn edit-btn">✏️ Edit</button>
          <button class="icon-btn delete delete-btn">🗑️ Delete</button>
        </div>
      </div>

      <p class="post-text">${escapeHTML(post.text)}</p>

      <div class="edit-area hidden">
        <textarea rows="3">${escapeHTML(post.text)}</textarea>
        <div class="edit-buttons">
          <button class="secondary-btn cancel-edit-btn">Cancel</button>
          <button class="primary-btn save-edit-btn">Save</button>
        </div>
      </div>

      ${imageHTML}

      <div class="post-stats">
        <span>👍 ${post.likes}</span>
        <span>${post.comments.length} comment${post.comments.length === 1 ? "" : "s"}</span>
      </div>

      <div class="post-buttons">
        <button class="like-btn ${isLiked ? "liked" : ""}">👍 ${isLiked ? "Liked" : "Like"}</button>
        <button class="comment-focus-btn">💬 Comment</button>
      </div>

      <div class="comments">
        ${commentsHTML}
        <form class="comment-form">
          <div class="avatar tiny">${avatarContent(CURRENT_USER)}</div>
          <input type="text" placeholder="Write a comment..." required>
        </form>
      </div>
    </article>`;
}

// Draws all posts (the backend already sends them newest first)
function renderPosts() {
  postsContainer.innerHTML = posts.map(createPostHTML).join("");
  emptyState.textContent = "No posts yet. Be the first to share something!";
  emptyState.classList.toggle("hidden", posts.length > 0);
}

// Redraws one post with fresh data from the backend. The other posts are not
// touched, and anything half-typed in this post (comment or edit) is kept.
function refreshPost(updatedPost) {
  posts = posts.map((post) => (post._id === updatedPost._id ? updatedPost : post));

  const oldEl = findPostElement(updatedPost._id);
  if (!oldEl) return;

  const commentDraft = oldEl.querySelector(".comment-form input").value;
  const isEditing = !oldEl.querySelector(".edit-area").classList.contains("hidden");
  const editDraft = oldEl.querySelector(".edit-area textarea").value;

  oldEl.outerHTML = createPostHTML(updatedPost);

  const newEl = findPostElement(updatedPost._id);
  newEl.querySelector(".comment-form input").value = commentDraft;
  if (isEditing) {
    openEditor(newEl);
    newEl.querySelector(".edit-area textarea").value = editDraft;
  }
}

function openEditor(postEl) {
  postEl.querySelector(".post-text").classList.add("hidden");
  postEl.querySelector(".edit-area").classList.remove("hidden");
}

function closeEditor(postEl) {
  postEl.querySelector(".post-text").classList.remove("hidden");
  postEl.querySelector(".edit-area").classList.add("hidden");
}

// ---------- Get posts: GET /posts ----------
async function loadPosts() {
  try {
    posts = await apiRequest("/posts");
    renderPosts();
  } catch (error) {
    emptyState.textContent = "Could not load posts. " + error.message;
    emptyState.classList.remove("hidden");
  }
}

// ---------- Composer: image selection ----------
postImage.addEventListener("change", () => {
  const file = postImage.files[0];
  if (!file) return;

  selectedImage = file; // the real file, uploaded when the post is created

  // FileReader turns the image into a data URL we can show right away
  const reader = new FileReader();
  reader.onload = () => {
    previewImg.src = reader.result;
    imagePreview.classList.remove("hidden");
  };
  reader.readAsDataURL(file);
});

function clearImage() {
  selectedImage = null;
  postImage.value = "";
  previewImg.src = "";
  imagePreview.classList.add("hidden");
}

removeImageBtn.addEventListener("click", clearImage);

// ---------- Create post: POST /posts ----------
createPostBtn.addEventListener("click", async () => {
  const text = postText.value.trim();

  if (!text && !selectedImage) {
    alert("Please write something or add a photo.");
    return;
  }

  // FormData can carry text and a file together.
  // Don't set Content-Type: the browser adds it with the correct boundary.
  const formData = new FormData();
  formData.append("userName", CURRENT_USER);
  formData.append("text", text);
  if (selectedImage) {
    formData.append("image", selectedImage); // same name as upload.single("image")
  }

  createPostBtn.disabled = true; // a double click must not create two posts
  try {
    const newPost = await apiRequest("/posts", { method: "POST", body: formData });

    posts.unshift(newPost);
    postsContainer.insertAdjacentHTML("afterbegin", createPostHTML(newPost));
    emptyState.classList.add("hidden");

    postText.value = "";
    clearImage();
  } catch (error) {
    alert(error.message);
  } finally {
    createPostBtn.disabled = false;
  }
});

// ---------- Like / Unlike: PUT /posts/:id/like or /unlike ----------
async function toggleLike(id) {
  const action = likedPosts.has(id) ? "unlike" : "like";
  const updatedPost = await apiRequest(`/posts/${id}/${action}`, { method: "PUT" });

  if (action === "like") {
    likedPosts.add(id);
  } else {
    likedPosts.delete(id);
  }
  saveLikedPosts();
  refreshPost(updatedPost);
}

// ---------- Update post: PUT /posts/:id ----------
async function saveEdit(id, postEl) {
  const newText = postEl.querySelector(".edit-area textarea").value.trim();
  if (!newText && !findPost(id).image) {
    alert("Post text cannot be empty.");
    return;
  }

  const updatedPost = await apiRequest(`/posts/${id}`, jsonOptions("PUT", { text: newText }));
  closeEditor(postEl);
  refreshPost(updatedPost);
}

// ---------- Delete post: DELETE /posts/:id ----------
async function deletePost(id, postEl) {
  if (!confirm("Delete this post?")) return;

  await apiRequest(`/posts/${id}`, { method: "DELETE" });

  posts = posts.filter((post) => post._id !== id);
  likedPosts.delete(id);
  saveLikedPosts();
  postEl.remove();
  emptyState.classList.toggle("hidden", posts.length > 0);
}

// ---------- Post buttons (one listener for all posts) ----------
// Event delegation: we listen on the container and check which button was clicked.
postsContainer.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  const postEl = event.target.closest(".post");
  if (!button || !postEl) return;

  const id = postEl.dataset.id;

  // These buttons only change the page, no backend needed
  if (button.matches(".comment-focus-btn")) {
    postEl.querySelector(".comment-form input").focus();
    return;
  }
  if (button.matches(".edit-btn")) {
    openEditor(postEl);
    postEl.querySelector(".edit-area textarea").focus();
    return;
  }
  if (button.matches(".cancel-edit-btn")) {
    postEl.querySelector(".edit-area textarea").value = findPost(id).text;
    closeEditor(postEl);
    return;
  }

  // These buttons call the backend. The button is disabled while we wait,
  // so a double click can't send the same request twice.
  button.disabled = true;
  try {
    if (button.matches(".like-btn")) await toggleLike(id);
    if (button.matches(".save-edit-btn")) await saveEdit(id, postEl);
    if (button.matches(".delete-btn")) await deletePost(id, postEl);
  } catch (error) {
    alert(error.message);
  } finally {
    button.disabled = false;
  }
});

// ---------- Add comment: POST /posts/:id/comments ----------
postsContainer.addEventListener("submit", async (event) => {
  if (!event.target.matches(".comment-form")) return;
  event.preventDefault();

  const id = event.target.closest(".post").dataset.id;
  const input = event.target.querySelector("input");
  const text = input.value.trim();
  if (!text || input.disabled) return;

  input.disabled = true;
  try {
    const updatedPost = await apiRequest(
      `/posts/${id}/comments`,
      jsonOptions("POST", { userName: CURRENT_USER, text: text })
    );
    input.value = "";
    refreshPost(updatedPost);
    findPostElement(id).querySelector(".comment-form input").focus();
  } catch (error) {
    alert(error.message);
  } finally {
    input.disabled = false;
  }
});

// ---------- Start ----------
loadPosts();

const { Router } = require("express");
const router = Router();
const multer = require("multer");
const blogModel = require("../models/blog");
const commentModel = require("../models/comments");
const { uploadImage } = require("../services/cloudinary");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    return cb(new Error("Only image files are allowed"));
  },
});

// small guard, mirrors the userSchema role field you already have
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).send("Admins only");
  }
  next();
}

// ✅ Render Add Blog Page
router.get("/addnew", (req, res) => {
  return res.render("addblogs", { user: req.user });
});

// ✅ Render Edit Blog Page
router.get("/edit/:id", async (req, res) => {
  try {
    if (!req.user) return res.status(401).send("You must be logged in");

    const blog = await blogModel.findById(req.params.id);
    if (!blog) return res.status(404).send("Blog not found");
    if (blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).send("Unauthorized");
    }

    return res.render("editblog", { blog, user: req.user });
  } catch (error) {
    console.error("Error loading edit page:", error);
    return res.status(400).send("Invalid blog id");
  }
});

// ✅ Admin: list posts awaiting review
// Must stay above "/:id" or it'll be swallowed by the generic param route
router.get("/admin/review", requireAdmin, async (req, res) => {
  try {
    const blogs = await blogModel
      .find({ status: "pending_review" })
      .populate("createdBy")
      .sort({ createdAt: 1 });

    return res.render("adminReview", { user: req.user, blogs });
  } catch (error) {
    console.error("Error loading review queue:", error);
    return res.status(500).send("Internal Server Error");
  }
});

// ✅ Admin: approve a post
router.post("/admin/review/:id/approve", requireAdmin, async (req, res) => {
  try {
    const blog = await blogModel.findById(req.params.id);
    if (!blog) return res.status(404).send("Blog not found");

    blog.status = "published";
    blog.reviewFeedback = "";
    blog.reviewedBy = req.user._id;
    await blog.save();

    return res.redirect("/blog/admin/review");
  } catch (error) {
    console.error("Error approving blog:", error);
    return res.status(500).send("Internal Server Error");
  }
});

// ✅ Admin: reject a post (with feedback)
router.post("/admin/review/:id/reject", requireAdmin, async (req, res) => {
  try {
    const blog = await blogModel.findById(req.params.id);
    if (!blog) return res.status(404).send("Blog not found");

    blog.status = "rejected";
    blog.reviewFeedback = (req.body.feedback || "").trim();
    blog.reviewedBy = req.user._id;
    await blog.save();

    return res.redirect("/blog/admin/review");
  } catch (error) {
    console.error("Error rejecting blog:", error);
    return res.status(500).send("Internal Server Error");
  }
});

// ✅ Get Single Blog
router.get("/:id", async (req, res) => {
  try {
    const blog = await blogModel.findById(req.params.id).populate("createdBy");
    if (!blog) return res.status(404).send("Blog not found");

    const isOwner = req.user && blog.createdBy._id.toString() === req.user._id.toString();
    const isAdmin = req.user && req.user.role === "admin";

    // hide non-published posts from everyone except their author and admins
    if (blog.status !== "published" && !isOwner && !isAdmin) {
      return res.status(404).send("Blog not found");
    }

    const comments = await commentModel
      .find({ blogId: req.params.id })
      .populate("createdBy");
    return res.render("blog", { blog, user: req.user, comments });
  } catch (error) {
    console.error("Error loading blog:", error);
    return res.status(400).send("Invalid blog id");
  }
});

// ✅ Create Blog
router.post("/", upload.single("coverimage"), async (req, res) => {
  try {
    const { title, body } = req.body;
    if (!title || !body) {
      return res.status(400).send("All fields are required");
    }
    if (!req.user) {
      return res.status(401).send("You must be logged in");
    }

    // admins publish instantly, everyone else goes through review
    const status = req.user.role === "admin" ? "published" : "pending_review";

    const coverimage = req.file
      ? await uploadImage(req.file.buffer, 'blog_app/blog-covers')
      : null;

    const blog = await blogModel.create({
      title,
      body,
      coverimage,
      createdBy: req.user._id,
      status,
    });

    console.log("Blog created:", blog);
    return res.redirect(`/blog/${blog._id}`);
  } catch (err) {
    console.error("Error creating blog:", {
      message: err.message,
      code: err.code,
      providerCode: err.providerCode,
      providerMessage: err.providerMessage,
    });
    return res.status(err.statusCode || 500).send(
      err.userMessage || "Unable to create the blog"
    );
  }
});

// ✅ Add Comment to Blog
router.post("/comment/:blogId", async (req, res) => {
  try {
    if (!req.user) return res.status(401).send("You must be logged in");

    const content = typeof req.body.content === "string" ? req.body.content.trim() : "";
    if (!content) return res.status(400).send("Comment cannot be empty");

    const blog = await blogModel.exists({ _id: req.params.blogId });
    if (!blog) return res.status(404).send("Blog not found");

    await commentModel.create({
      content,
      blogId: req.params.blogId,
      createdBy: req.user._id,
    });
    return res.redirect(`/blog/${req.params.blogId}`);
  } catch (error) {
    console.error("Error creating comment:", error);
    return res.status(400).send("Unable to post comment");
  }
});


// ✅ UPDATE Blog Route
router.post("/update/:id", upload.single("coverimage"), async (req, res) => {
  try {
    const { title, body } = req.body;
    const blog = await blogModel.findById(req.params.id);

    if (!blog) return res.status(404).send("Blog not found");
    if (!req.user || blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).send("Unauthorized");
    }

    // Update fields
    blog.title = title || blog.title;
    blog.body = body || blog.body;
    if (req.file) {
      blog.coverimage = await uploadImage(req.file.buffer, 'blog_app/blog-covers');
    }

    // editing sends it back through review, unless an admin is editing
    if (req.user.role !== "admin") {
      blog.status = "pending_review";
      blog.reviewFeedback = "";
    }

    await blog.save();
    console.log("Blog updated:", blog);
    return res.redirect(`/blog/${blog._id}`);
  } catch (err) {
    console.error("Error updating blog:", {
      message: err.message,
      code: err.code,
      providerCode: err.providerCode,
      providerMessage: err.providerMessage,
    });
    return res.status(err.statusCode || 500).send(
      err.userMessage || "Unable to update the blog"
    );
  }
});


// ✅ DELETE Blog Route
router.post("/delete/:id", async (req, res) => {
  try {
    const blog = await blogModel.findById(req.params.id);

    if (!blog) return res.status(404).send("Blog not found");
    if (!req.user || blog.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).send("Unauthorized");
    }

    await blogModel.findByIdAndDelete(req.params.id);
    console.log("Blog deleted:", req.params.id);
    return res.redirect("/"); // redirect to home after delete
  } catch (err) {
    console.error("Error deleting blog:", err);
    return res.status(500).send("Internal Server Error");
  }
});

module.exports = router;
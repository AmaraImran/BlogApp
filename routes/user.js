const {Router}=require('express');
const router=Router();
const multer=require('multer');
const path=require('path');
const fs=require('fs');
const User=require('../models/user')
const blogModel=require('../models/blog')
const commentModel=require('../models/comments')

// ✅ Multer setup for profile image uploads
const profileUploadDir = path.join(__dirname, '..', 'public', 'uploads', 'profiles');
fs.mkdirSync(profileUploadDir, { recursive: true });

const profileStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, profileUploadDir);
  },
  filename: function (req, file, cb) {
    const safeOriginalName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${req.user._id}-${Date.now()}-${safeOriginalName}`);
  },
});
const uploadProfile = multer({
  storage: profileStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) return cb(null, true);
    return cb(new Error("Only image files are allowed"));
  },
});

const isProduction = process.env.NODE_ENV === 'production';

function getTokenCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000,
  };
}

function requireLogin(req, res, next) {
  if (!req.user) return res.status(401).send("You must be logged in");
  next();
}
router.get('/signin',(req,res)=>{
   return res.render('signin')
});
router.get('/signup',(req,res)=>{
   res.render('signup')
})
router.post('/signin', async (req, res) => {
  const { email, password } = req.body;

  try {
    const token = await User.loginWithEmailAndPassword(email, password);
    console.log("Generated token:", token);

    res.cookie("token", token, getTokenCookieOptions());

    return res.redirect('/');  // ✅ redirect after setting cookie
  } catch (error) {
    console.error("Login error:", error);
    return res.render('signin', { error: "Invalid email or password" });
  }
});
router.post('/signup', async (req, res) => {
  const { fullname, email, password } = req.body;

  if (!fullname || !email || !password) {
    return res.status(400).send("All fields are required");
  }

  try {
    await User.create({
      fullname,
      email,
      password
    });
    res.redirect('/');
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).send("Internal server error");
  }
});
router.get('/logout', (req, res) => {
  res.clearCookie('token', getTokenCookieOptions());
  res.redirect('/');
});

// ✅ Edit own profile (bio + profile image)
// Must stay above "/:id" or it'll be swallowed by the generic param route
router.get('/edit-profile', requireLogin, (req, res) => {
  return res.render('editProfile', { user: req.user });
});

router.post('/edit-profile', requireLogin, uploadProfile.single('profileImage'), async (req, res) => {
  try {
    const updates = {};

    if (typeof req.body.bio === 'string') {
      updates.bio = req.body.bio.trim().slice(0, 250);
    }
    if (req.file) {
      updates.profileImage = `/uploads/profiles/${req.file.filename}`;
    }

    await User.findByIdAndUpdate(req.user._id, updates);
    return res.redirect(`/user/${req.user._id}`);
  } catch (error) {
    console.error("Error updating profile:", error);
    return res.status(500).send("Internal Server Error");
  }
});

// ✅ Author public profile page
// Must stay below /signin, /signup, /logout, /edit-profile so those aren't swallowed by :id
router.get('/:id', async (req, res) => {
  try {
    const author = await User.findById(req.params.id);
    if (!author) return res.status(404).send('Author not found');

    const isSelfOrAdmin = req.user && (
      req.user._id.toString() === author._id.toString() || req.user.role === 'admin'
    );

    const filter = isSelfOrAdmin
      ? { createdBy: author._id }
      : { createdBy: author._id, status: 'published' };

    const blogs = await blogModel.find(filter).sort({ createdAt: -1 });

    const publishedBlogIds = blogs.filter(b => b.status === 'published').map(b => b._id);
    const totalComments = await commentModel.countDocuments({ blogId: { $in: publishedBlogIds } });

    return res.render('author', {
      user: req.user,
      author,
      blogs,
      totalComments
    });
  } catch (error) {
    console.error("Error loading author profile:", error);
    return res.status(400).send("Invalid author id");
  }
});

module.exports=router;
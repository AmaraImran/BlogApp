require('dotenv').config();
const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const cookieparser = require('cookie-parser');
const expressStatic = require('express').static;
const { checkforauthenticationToken } = require('./middlewares/authentication');
const blog = require('./models/blog');
const { uploadRoot } = require('./services/uploadPaths');

const app = express();

app.set('trust proxy', 1);

async function startServer() {
  if (!process.env.MONGO_URL) {
    throw new Error('MONGO_URL is missing. Configure it in the deployment environment.');
  }

  await mongoose.connect(process.env.MONGO_URL, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });
  console.log('✅ Database connected successfully');

  const Port = process.env.PORT || 8000;
  app.listen(Port, () => {
    console.log(`🚀 Server running on port ${Port}`);
  });
}

app.use(express.urlencoded({ extended: true }));
app.use(cookieparser());
app.use(expressStatic(path.join(__dirname, 'public')));
app.use('/uploads', expressStatic(uploadRoot));
app.use(checkforauthenticationToken("token"));

// Routes
const userRoutes = require('./routes/user');
const blogRoutes = require('./routes/blog');
app.use('/user', userRoutes);
app.use('/blog', blogRoutes);

// Views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Home route
app.get('/', async (req, res) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const requestedLimit = Number.parseInt(req.query.limit, 10) || 6;
    const limit = [6, 9, 12].includes(requestedLimit) ? requestedLimit : 6;

    const featured = await blog.findOne({ status: 'published' })
      .sort({ createdAt: -1 })
      .populate('createdBy');

    const gridFilter = featured
      ? { status: 'published', _id: { $ne: featured._id } }
      : { status: 'published' };

    const totalBlogs = await blog.countDocuments(gridFilter);
    const totalPages = Math.max(Math.ceil(totalBlogs / limit), 1);
    const currentPage = Math.min(page, totalPages);

    const allblogs = await blog.find(gridFilter)
      .populate('createdBy')
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * limit)
      .limit(limit);

    res.render('home', {
      user: req.user,
      featured,
      blogs: allblogs,
      pagination: {
        currentPage,
        totalPages,
        limit,
        totalBlogs
      }
    });
  } catch (error) {
    console.error("Error loading home:", error.message);
    res.status(500).send("Internal Server Error");
  }
});

// Multer and other route errors must be handled after all routes.
app.use((error, req, res, next) => {
  if (error instanceof require('multer').MulterError) {
    console.error('Upload error:', error);
    return res.status(400).send(
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Image must be smaller than 5 MB'
        : 'Image upload failed'
    );
  }

  if (error) {
    console.error('Unhandled server error:', error);
    return res.status(error.statusCode || 500).send(
      error.userMessage || error.message || 'Request failed'
    );
  }

  return next();
});

startServer().catch(error => {
  console.error('❌ Server startup failed:', error.message);
  process.exitCode = 1;
});
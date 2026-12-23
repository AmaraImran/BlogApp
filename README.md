# BlogApp

A full-stack blog application built with Node.js, Express, MongoDB, EJS, and Cloudinary.

**Live application:** https://blog-app-kappa-plum.vercel.app/

## Features

- User registration and login
- JWT cookie authentication
- Create, edit, and delete blog posts
- Blog cover image uploads through Cloudinary
- Profile image and bio editing
- Published, pending-review, and rejected post states
- Admin review, approval, and rejection workflow
- Blog comments
- Public author profiles
- Featured and paginated blog listings
- Responsive EJS views

## Tech Stack

- Node.js
- Express 5
- MongoDB with Mongoose
- EJS templates
- Multer
- Cloudinary
- JSON Web Tokens
- cookie-parser
- dotenv

## Project Structure

```text
BlogApp/
|-- app.js
|-- routes/
|   |-- blog.js
|   `-- user.js
|-- models/
|   |-- blog.js
|   |-- comments.js
|   `-- user.js
|-- middlewares/
|   `-- authentication.js
|-- services/
|   |-- authentication.js
|   |-- cloudinary.js
|   `-- uploadPaths.js
|-- views/
|-- public/
|-- package.json
`-- README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- A MongoDB database
- A Cloudinary account

## Environment Variables

Create a `.env` file in the project root:

```env
MONGO_URL=mongodb+srv://username:password@cluster/database
JWT_SECRET=your-long-random-secret
PORT=8000
NODE_ENV=development

CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Do not commit `.env` or real credentials.

## Local Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/AmaraImran/BlogApp.git
   cd BlogApp
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure the environment variables shown above.

4. Start the application:

   ```bash
   npm start
   ```

5. Open `http://localhost:8000`.

## Image Uploads

Uploaded blog covers and profile images are sent to Cloudinary from memory using Multer. They are not stored in the local `public/uploads` folder.

Cloudinary folders:

- Blog covers: `blog_app/blog-covers`
- Profile images: `blog_app/profile-images/<user-id>`

Supported file limits:

- Blog cover images: 5 MB
- Profile images: 3 MB

## Routes

### Pages

| Method | Route | Description |
|---|---|---|
| GET | `/` | Blog home page |
| GET | `/blog/addnew` | Add blog form |
| GET | `/blog/:id` | View a blog |
| GET | `/blog/edit/:id` | Edit an owned blog |
| GET | `/user/signin` | Sign-in page |
| GET | `/user/signup` | Sign-up page |
| GET | `/user/edit-profile` | Edit the signed-in user's profile |
| GET | `/user/:id` | Public author profile |
| GET | `/blog/admin/review` | Admin review queue |

### Actions

| Method | Route | Description |
|---|---|---|
| POST | `/user/signup` | Register a user |
| POST | `/user/signin` | Sign in |
| GET | `/user/logout` | Sign out |
| POST | `/blog` | Create a blog |
| POST | `/blog/update/:id` | Update a blog |
| POST | `/blog/delete/:id` | Delete a blog |
| POST | `/blog/comment/:blogId` | Add a comment |
| POST | `/user/edit-profile` | Update profile |
| POST | `/blog/admin/review/:id/approve` | Publish a pending blog |
| POST | `/blog/admin/review/:id/reject` | Reject a pending blog |

## Production Deployment

Deploy the application to a Node-compatible hosting platform and configure all environment variables in the hosting dashboard.

Required environment variables:

- `MONGO_URL`
- `JWT_SECRET`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Set `NODE_ENV=production` in production. The application uses secure, `SameSite=None` authentication cookies in production.

## Troubleshooting

If image uploads fail:

1. Confirm all three Cloudinary variables exist in the production environment.
2. Verify the Cloudinary API key and secret belong to the configured cloud name.
3. Ensure the image is smaller than 5 MB for blog covers or 3 MB for profile images.
4. Check the server logs for `CLOUDINARY_CONFIG_MISSING`, `CLOUDINARY_AUTH_FAILED`, `CLOUDINARY_INVALID_IMAGE`, or `CLOUDINARY_UPLOAD_FAILED`.

If the application cannot start, verify that `MONGO_URL` is set and that MongoDB allows connections from the deployment server.

## Author

Amara Imran

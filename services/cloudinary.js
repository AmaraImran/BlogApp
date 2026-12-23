require('dotenv').config();

const { Readable } = require('stream');
const cloudinary = require('cloudinary').v2;

function uploadImage(buffer, folder) {
  return new Promise((resolve, reject) => {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      const error = new Error(
        'Cloudinary environment variables are missing: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET'
      );
      error.code = 'CLOUDINARY_CONFIG_MISSING';
      error.statusCode = 500;
      error.userMessage = 'Image upload is not configured on the server';
      return reject(error);
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          const uploadError = new Error(error.message || 'Cloudinary upload failed');
          uploadError.code = error.http_code === 401
            ? 'CLOUDINARY_AUTH_FAILED'
            : error.http_code === 400
              ? 'CLOUDINARY_INVALID_IMAGE'
              : 'CLOUDINARY_UPLOAD_FAILED';
          uploadError.statusCode = 502;
          uploadError.providerCode = error.http_code;
          uploadError.providerMessage = error.message;
          uploadError.userMessage = uploadError.code === 'CLOUDINARY_AUTH_FAILED'
            ? 'The image service rejected the server credentials'
            : uploadError.code === 'CLOUDINARY_INVALID_IMAGE'
              ? 'The selected image is invalid or unsupported'
              : 'The image service is unavailable or could not upload the image';
          return reject(uploadError);
        }
        return resolve(result.secure_url);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
}

module.exports = { uploadImage };

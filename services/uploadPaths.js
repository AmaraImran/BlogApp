const fs = require('fs');
const path = require('path');

const isProduction = process.env.NODE_ENV === 'production';
const uploadRoot = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : isProduction
    ? '/tmp/uploads'
    : path.join(__dirname, '..', 'public', 'uploads');

function getUploadPath(subdir = '') {
  const targetDir = subdir ? path.join(uploadRoot, subdir) : uploadRoot;
  fs.mkdirSync(targetDir, { recursive: true });
  return targetDir;
}

module.exports = {
  uploadRoot,
  getUploadPath,
};

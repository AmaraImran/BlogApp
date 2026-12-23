const fs = require('fs');
const path = require('path');

const uploadRoot = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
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

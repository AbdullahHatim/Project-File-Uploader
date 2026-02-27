const multer = require('multer');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

let storage;

if (process.env.MODE === 'production') {
  // Cloudinary configuration
  // cloudinary.config() will automatically use process.env.CLOUDINARY_URL
  cloudinary.config();

  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: 'project-file-uploader',
      resource_type: 'auto', // This allows uploading any file type
      public_id: (req, file) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        return file.fieldname + '-' + uniqueSuffix;
      },
    },
  });
} else {
  // Local storage configuration
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  });
}

const upload = multer({ storage: storage });

module.exports = upload;

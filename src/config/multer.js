const multer = require('multer');
const path = require('path');

// Set up storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // This is where the files will be saved
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    // We create a unique filename using the current timestamp and the original name
    // This prevents files with the same name from overwriting each other
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// Initialize multer with the storage configuration
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // Limit file size to 10MB for now
});

module.exports = upload;

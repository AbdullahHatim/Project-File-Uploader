const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = require('../config/multer');
const prisma = require('../config/db');
const { ensureAuthenticated } = require('../middleware/auth');

// @route   GET /upload
// @desc    Show upload form
router.get('/', ensureAuthenticated, (req, res) => {
  res.render('upload', {
    user: req.user,
    title: 'Upload File'
  });
});

// @route   POST /upload
// @desc    Handle file upload
router.post('/', ensureAuthenticated, (req, res) => {
  const uploadSingle = upload.single('file');

  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      let message = 'An error occurred during upload.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'File is too large! Maximum limit is 10MB.';
      }
      return res.render('upload', { 
        user: req.user, 
        error_msg: message 
      });
    } else if (err) {
      return res.render('upload', { 
        user: req.user, 
        error_msg: 'An unknown error occurred: ' + err.message 
      });
    }

    if (!req.file) {
      return res.render('upload', { 
        user: req.user, 
        error_msg: 'Please select a file to upload' 
      });
    }
    
    prisma.file.create({
      data: {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype,
        userId: req.user.id
      }
    })
    .then(() => {
      res.render('upload', { 
        user: req.user, 
        success_msg: `File "${req.file.originalname}" uploaded successfully! Redirecting to dashboard...` 
      });
    })
    .catch(dbErr => {
      console.error('Database error:', dbErr);
      res.render('upload', { 
        user: req.user, 
        error_msg: 'File uploaded but failed to register in database.' 
      });
    });
  });
});

module.exports = router;

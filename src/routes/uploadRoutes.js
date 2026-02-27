const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = require('../config/multer');
const prisma = require('../config/db');
const { ensureAuthenticated } = require('../middleware/auth');

// @route   GET /upload
// @desc    Show upload form
router.get('/', ensureAuthenticated, (req, res) => {
  const folderId = req.query.folderId || '';
  res.render('upload', {
    user: req.user,
    title: 'Upload File',
    folderId
  });
});

// @route   POST /upload
// @desc    Handle file upload
router.post('/', ensureAuthenticated, (req, res) => {
  const uploadSingle = upload.single('file');

  uploadSingle(req, res, (err) => {
    const folderId = req.body.folderId ? parseInt(req.body.folderId) : null;

    if (err instanceof multer.MulterError) {
      let message = 'An error occurred during upload.';
      if (err.code === 'LIMIT_FILE_SIZE') {
        message = 'File is too large! Maximum limit is 10MB.';
      }
      return res.render('upload', { 
        user: req.user, 
        error_msg: message,
        folderId
      });
    } else if (err) {
      return res.render('upload', { 
        user: req.user, 
        error_msg: 'An unknown error occurred: ' + err.message,
        folderId
      });
    }

    if (!req.file) {
      return res.render('upload', { 
        user: req.user, 
        error_msg: 'Please select a file to upload',
        folderId
      });
    }
    
    prisma.file.create({
      data: {
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype,
        userId: req.user.id,
        folderId: folderId
      }
    })
    .then(() => {
      // If uploaded from dashboard, redirect back to dashboard
      if (req.headers.referer && req.headers.referer.includes('/users/dashboard')) {
        return res.redirect(folderId ? `/users/dashboard?folderId=${folderId}` : '/users/dashboard');
      }

      res.render('upload', { 
        user: req.user, 
        success_msg: `File "${req.file.originalname}" uploaded successfully! Redirecting to dashboard...`,
        folderId
      });
    })
    .catch(dbErr => {
      console.error('Database error:', dbErr);
      res.render('upload', { 
        user: req.user, 
        error_msg: 'File uploaded but failed to register in database.',
        folderId
      });
    });
  });
});

module.exports = router;

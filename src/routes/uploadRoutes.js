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
router.post('/', ensureAuthenticated, async (req, res) => {
  const uploadSingle = upload.single('file');

  uploadSingle(req, res, async (err) => {
    const folderId = req.body.folderId ? parseInt(req.body.folderId) : null;

    if (err instanceof multer.MulterError) {
      let message = 'An error occurred during upload: ' + err.message;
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

    try {
      // Check storage limit
      const result = await prisma.file.aggregate({
        where: { userId: req.user.id },
        _sum: { size: true }
      });
      const currentSize = result._sum.size || 0;
      const limit = 250 * 1024 * 1024; // 250MB

      if (currentSize + req.file.size > limit) {
        // Delete the file that was just uploaded by multer
        const fs = require('fs');
        fs.unlinkSync(req.file.path);

        return res.render('upload', { 
          user: req.user, 
          error_msg: `Upload failed. You have reached your storage limit of 250MB. (Current: ${res.locals.formatBytes(currentSize)})`,
          folderId
        });
      }
      
      await prisma.file.create({
        data: {
          filename: req.file.filename,
          path: req.file.path,
          size: req.file.size,
          mimetype: req.file.mimetype,
          userId: req.user.id,
          folderId: folderId
        }
      });

      // If uploaded from dashboard, redirect back to dashboard
      if (req.headers.referer && req.headers.referer.includes('/users/dashboard')) {
        return res.redirect(folderId ? `/users/dashboard?folderId=${folderId}` : '/users/dashboard');
      }

      res.render('upload', { 
        user: req.user, 
        success_msg: `File "${req.file.originalname}" uploaded successfully! Redirecting to dashboard...`,
        folderId
      });
    } catch (dbErr) {
      console.error('Error during upload processing:', dbErr);
      res.render('upload', { 
        user: req.user, 
        error_msg: 'An error occurred while processing your upload.',
        folderId
      });
    }
  });
});

module.exports = router;

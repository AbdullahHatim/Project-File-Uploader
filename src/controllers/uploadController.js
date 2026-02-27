const multer = require('multer');
const upload = require('../config/multer');
const File = require('../models/File');
const fs = require('fs').promises;

exports.showUploadForm = (req, res) => {
  const folderId = req.query.folderId || '';
  res.render('upload', {
    user: req.user,
    title: 'Upload File',
    folderId
  });
};

exports.handleUpload = async (req, res) => {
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
      const currentSize = await File.aggregateSize(req.user.id);
      const limit = 250 * 1024 * 1024; // 250MB

      if (currentSize + req.file.size > limit) {
        // Delete the file that was just uploaded by multer
        await fs.unlink(req.file.path);

        return res.render('upload', { 
          user: req.user, 
          error_msg: `Upload failed. You have reached your storage limit of 250MB. (Current: ${res.locals.formatBytes(currentSize)})`,
          folderId
        });
      }
      
      await File.create({
        filename: req.file.filename,
        path: req.file.path,
        size: req.file.size,
        mimetype: req.file.mimetype,
        userId: req.user.id,
        folderId: folderId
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
};

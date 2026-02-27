const multer = require('multer');
const upload = require('../config/multer');
const File = require('../models/File');
const Folder = require('../models/Folder');
const Share = require('../models/Share');
const fs = require('fs').promises;
const { existsSync } = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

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
        // Delete the file that was just uploaded
        if (process.env.MODE === 'production') {
          await cloudinary.uploader.destroy(req.file.filename);
        } else {
          if (existsSync(req.file.path)) {
            await fs.unlink(req.file.path);
          }
        }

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

exports.downloadFile = async (req, res) => {
  const { id } = req.params;
  const { shareId } = req.query;

  try {
    let file;
    if (req.user) {
      // Try to find as owner
      file = await File.findUnique(id, req.user.id);
    }

    // If not owner or not logged in, check if it's via a share
    if (!file && shareId) {
      const share = await Share.findUnique(shareId, {
        folder: true
      });

      if (share && new Date() <= share.expiresAt) {
        // Check if file is in this folder or its subfolders
        const allFiles = await Folder.getAllFilesRecursively(share.folderId, share.folder.userId);
        file = allFiles.find(f => f.id === parseInt(id));
      }
    }

    if (!file) {
      return res.status(404).send('File not found or access denied');
    }

    if (process.env.MODE === 'production') {
      // For Cloudinary, we redirect to the URL
      return res.redirect(file.path);
    } else {
      // For local storage, we use res.download
      res.download(file.path, file.filename);
    }
  } catch (error) {
    console.error('Download error:', error);
    res.status(500).send('Error downloading file');
  }
};

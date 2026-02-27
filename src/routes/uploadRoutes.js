const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const uploadController = require('../controllers/uploadController');

// @route   GET /upload
// @desc    Show upload form
router.get('/', ensureAuthenticated, uploadController.showUploadForm);

// @route   POST /upload
// @desc    Handle file upload
router.post('/', ensureAuthenticated, uploadController.handleUpload);

// @route   GET /upload/download/:id
// @desc    Download a file
router.get('/download/:id', uploadController.downloadFile);

module.exports = router;

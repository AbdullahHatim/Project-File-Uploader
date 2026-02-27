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

module.exports = router;

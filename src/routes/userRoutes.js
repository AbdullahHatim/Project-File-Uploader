const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const userController = require('../controllers/userController');

// Dashboard
router.get('/dashboard', ensureAuthenticated, userController.showDashboard);

// File Details
router.get('/files/:id/details', ensureAuthenticated, userController.showFileDetails);

// Folder Details
router.get('/folders/:id/details', ensureAuthenticated, userController.showFolderDetails);

// Delete File
router.post('/files/:id/delete', ensureAuthenticated, userController.deleteFile);

module.exports = router;

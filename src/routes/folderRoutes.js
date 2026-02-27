const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const folderController = require('../controllers/folderController');

// Create Folder
router.post('/create', ensureAuthenticated, folderController.createFolder);

// Update Folder (Rename)
router.post('/update/:id', ensureAuthenticated, folderController.updateFolder);

// Delete Folder
router.post('/delete/:id', ensureAuthenticated, folderController.deleteFolder);

// Download Folder
router.get('/download/:id', folderController.downloadFolder);

module.exports = router;

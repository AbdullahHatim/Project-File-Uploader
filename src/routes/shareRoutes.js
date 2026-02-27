const express = require('express');
const router = express.Router();
const shareController = require('../controllers/shareController');
const { ensureAuthenticated } = require('../middleware/auth');

// Public route to view shared folder
router.get('/share/:shareId', shareController.viewSharedFolder);

// Protected routes to manage shares
router.get('/shares', ensureAuthenticated, shareController.listMyShares);
router.get('/folder/:folderId/share', ensureAuthenticated, shareController.showShareForm);
router.post('/folder/:folderId/share', ensureAuthenticated, shareController.generateShareLink);
router.post('/share/:shareId/delete', ensureAuthenticated, shareController.deleteShare);

module.exports = router;

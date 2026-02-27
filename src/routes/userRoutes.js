const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const prisma = require('../config/db');

// Dashboard
router.get('/dashboard', ensureAuthenticated, async (req, res) => {
  const folderId = req.query.folderId ? parseInt(req.query.folderId) : null;
  
  try {
    // Fetch current folder if folderId is provided
    let currentFolder = null;
    if (folderId) {
      currentFolder = await prisma.folder.findUnique({
        where: { id: folderId, userId: req.user.id },
        include: { parent: true }
      });
    }

    // Fetch folders in the current directory
    const folders = await prisma.folder.findMany({
      where: {
        userId: req.user.id,
        parentId: folderId
      },
      orderBy: { name: 'asc' }
    });

    // Fetch files in the current directory
    const files = await prisma.file.findMany({
      where: {
        userId: req.user.id,
        folderId: folderId
      },
      orderBy: { createdAt: 'desc' }
    });

    res.render('dashboard', {
      folders,
      files,
      currentFolder,
      folderId
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error loading dashboard');
  }
});

module.exports = router;

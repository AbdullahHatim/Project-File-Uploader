const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const prisma = require('../config/db');
const fs = require('fs');

// Create Folder
router.post('/create', ensureAuthenticated, async (req, res) => {
  const { name, parentId } = req.body;
  try {
    await prisma.folder.create({
      data: {
        name,
        userId: req.user.id,
        parentId: parentId ? parseInt(parentId) : null,
      },
    });
    res.redirect(parentId ? `/users/dashboard?folderId=${parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error creating folder');
  }
});

// Update Folder (Rename)
router.post('/update/:id', ensureAuthenticated, async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  try {
    const folder = await prisma.folder.update({
      where: { id: parseInt(id), userId: req.user.id },
      data: { name },
    });
    res.redirect(folder.parentId ? `/users/dashboard?folderId=${folder.parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error updating folder');
  }
});

// Delete Folder
router.post('/delete/:id', ensureAuthenticated, async (req, res) => {
  const { id } = req.params;
  try {
    const folderId = parseInt(id);
    
    // Helper to get all files in folder and subfolders
    const getAllFilesRecursively = async (fId) => {
      let files = await prisma.file.findMany({
        where: { folderId: fId, userId: req.user.id }
      });
      
      const subfolders = await prisma.folder.findMany({
        where: { parentId: fId, userId: req.user.id }
      });
      
      for (const sub of subfolders) {
        const subFiles = await getAllFilesRecursively(sub.id);
        files = files.concat(subFiles);
      }
      return files;
    };

    const filesToDelete = await getAllFilesRecursively(folderId);

    const folder = await prisma.folder.findUnique({
      where: { id: folderId, userId: req.user.id },
    });
    
    if (!folder) {
      return res.status(404).send('Folder not found');
    }

    // Delete from database (cascade will handle subfolders and file records)
    await prisma.folder.delete({
      where: { id: folderId, userId: req.user.id },
    });

    // Delete files from disk
    filesToDelete.forEach(file => {
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    });
    
    res.redirect(folder.parentId ? `/users/dashboard?folderId=${folder.parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting folder');
  }
});

module.exports = router;

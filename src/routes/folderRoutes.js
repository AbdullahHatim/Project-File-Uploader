const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const prisma = require('../config/db');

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
    const folder = await prisma.folder.findUnique({
      where: { id: parseInt(id), userId: req.user.id },
    });
    
    if (!folder) {
      return res.status(404).send('Folder not found');
    }

    await prisma.folder.delete({
      where: { id: parseInt(id), userId: req.user.id },
    });
    
    res.redirect(folder.parentId ? `/users/dashboard?folderId=${folder.parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting folder');
  }
});

module.exports = router;

const express = require('express');
const router = express.Router();
const { ensureAuthenticated } = require('../middleware/auth');
const prisma = require('../config/db');
const fs = require('fs');
const path = require('path');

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

// File Details
router.get('/files/:id/details', ensureAuthenticated, async (req, res) => {
  const { id } = req.params;
  try {
    const file = await prisma.file.findUnique({
      where: { id: parseInt(id), userId: req.user.id },
      include: { folder: true }
    });
    if (!file) return res.status(404).send('File not found');
    res.render('details', { type: 'file', item: file });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error loading file details');
  }
});

// Folder Details
router.get('/folders/:id/details', ensureAuthenticated, async (req, res) => {
  const { id } = req.params;
  try {
    const folder = await prisma.folder.findUnique({
      where: { id: parseInt(id), userId: req.user.id },
      include: { 
        parent: true,
        files: true,
        children: true
      }
    });
    if (!folder) return res.status(404).send('Folder not found');
    res.render('details', { type: 'folder', item: folder });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error loading folder details');
  }
});

// Delete File
router.post('/files/:id/delete', ensureAuthenticated, async (req, res) => {
  const { id } = req.params;
  try {
    const file = await prisma.file.findUnique({
      where: { id: parseInt(id), userId: req.user.id }
    });

    if (!file) {
      return res.status(404).send('File not found');
    }

    // Delete from database
    await prisma.file.delete({
      where: { id: parseInt(id), userId: req.user.id }
    });

    // Delete from actual storage
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    res.redirect(file.folderId ? `/users/dashboard?folderId=${file.folderId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting file');
  }
});

module.exports = router;

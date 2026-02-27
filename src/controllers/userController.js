const Folder = require('../models/Folder');
const File = require('../models/File');
const fs = require('fs').promises;
const { existsSync } = require('fs');
const cloudinary = require('cloudinary').v2;

exports.showDashboard = async (req, res) => {
  const folderId = req.query.folderId ? parseInt(req.query.folderId) : null;
  
  try {
    // Fetch current folder if folderId is provided
    let currentFolder = null;
    if (folderId) {
      currentFolder = await Folder.findUnique(folderId, req.user.id, { parent: true });
    }

    // Fetch folders in the current directory
    const folders = await Folder.findMany({
      userId: req.user.id,
      parentId: folderId
    }, { name: 'asc' });

    // Fetch files in the current directory
    const files = await File.findMany({
      userId: req.user.id,
      folderId: folderId
    }, { createdAt: 'desc' });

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
};

exports.showFileDetails = async (req, res) => {
  const { id } = req.params;
  try {
    const file = await File.findUnique(id, req.user.id, { folder: true });
    if (!file) return res.status(404).send('File not found');
    res.render('details', { type: 'file', item: file });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error loading file details');
  }
};

exports.showFolderDetails = async (req, res) => {
  const { id } = req.params;
  try {
    const folder = await Folder.findUnique(id, req.user.id, { 
      parent: true,
      files: true,
      children: true
    });
    if (!folder) return res.status(404).send('Folder not found');
    res.render('details', { type: 'folder', item: folder });
  } catch (error) {
    console.error(error);
    res.status(500).send('Error loading folder details');
  }
};

exports.deleteFile = async (req, res) => {
  const { id } = req.params;
  try {
    const file = await File.findUnique(id, req.user.id);

    if (!file) {
      return res.status(404).send('File not found');
    }

    // Delete from actual storage first
    if (process.env.MODE === 'production') {
      // For Cloudinary, filename is the public_id
      await cloudinary.uploader.destroy(file.filename);
    } else {
      if (existsSync(file.path)) {
        await fs.unlink(file.path);
      }
    }

    // Delete from database
    await File.delete(id, req.user.id);

    res.redirect(file.folderId ? `/users/dashboard?folderId=${file.folderId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting file');
  }
};

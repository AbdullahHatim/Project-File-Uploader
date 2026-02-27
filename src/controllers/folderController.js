const Folder = require('../models/Folder');
const fs = require('fs').promises;
const { existsSync } = require('fs');

exports.createFolder = async (req, res) => {
  const { name, parentId } = req.body;
  try {
    await Folder.create({
      name,
      userId: req.user.id,
      parentId: parentId ? parseInt(parentId) : null,
    });
    res.redirect(parentId ? `/users/dashboard?folderId=${parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error creating folder');
  }
};

exports.updateFolder = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  try {
    const folder = await Folder.update(id, req.user.id, { name });
    res.redirect(folder.parentId ? `/users/dashboard?folderId=${folder.parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error updating folder');
  }
};

exports.deleteFolder = async (req, res) => {
  const { id } = req.params;
  try {
    const folderId = parseInt(id);
    const filesToDelete = await Folder.getAllFilesRecursively(folderId, req.user.id);

    const folder = await Folder.findUnique(folderId, req.user.id);
    
    if (!folder) {
      return res.status(404).send('Folder not found');
    }

    // Delete files from disk first
    await Promise.all(filesToDelete.map(async (file) => {
      if (existsSync(file.path)) {
        try {
          await fs.unlink(file.path);
        } catch (err) {
          console.error(`Failed to delete file ${file.path}:`, err);
        }
      }
    }));

    // Delete from database (cascade will handle subfolders and file records)
    await Folder.delete(folderId, req.user.id);
    
    res.redirect(folder.parentId ? `/users/dashboard?folderId=${folder.parentId}` : '/users/dashboard');
  } catch (error) {
    console.error(error);
    res.status(500).send('Error deleting folder');
  }
};

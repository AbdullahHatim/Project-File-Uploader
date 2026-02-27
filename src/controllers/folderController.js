const Folder = require('../models/Folder');
const Share = require('../models/Share');
const fs = require('fs').promises;
const { existsSync } = require('fs');
const archiver = require('archiver');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const axios = require('axios');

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

    // Delete files from storage first
    await Promise.all(filesToDelete.map(async (file) => {
      if (process.env.MODE === 'production') {
        try {
          await cloudinary.uploader.destroy(file.filename);
        } catch (err) {
          console.error(`Failed to delete file ${file.filename} from Cloudinary:`, err);
        }
      } else {
        if (existsSync(file.path)) {
          try {
            await fs.unlink(file.path);
          } catch (err) {
            console.error(`Failed to delete file ${file.path}:`, err);
          }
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

exports.downloadFolder = async (req, res) => {
  const { id } = req.params;
  const { shareId } = req.query;

  try {
    let folder;
    if (req.user) {
      folder = await Folder.findUnique(id, req.user.id);
    }

    if (!folder && shareId) {
      const share = await Share.findUnique(shareId, {
        folder: true
      });

      if (share && new Date() <= share.expiresAt) {
        // Check if the requested folder is the shared folder or a subfolder of it
        if (share.folderId === parseInt(id)) {
          folder = share.folder;
        } else {
          // Check if it's a subfolder
          const subfolders = await Folder.findMany({ userId: share.folder.userId });
          // This is a bit inefficient, but let's find if id is a descendant of share.folderId
          const isDescendant = async (currentId, targetId) => {
            if (currentId === targetId) return true;
            const children = await Folder.findMany({ parentId: currentId });
            for (const child of children) {
              if (await isDescendant(child.id, targetId)) return true;
            }
            return false;
          };
          
          if (await isDescendant(share.folderId, parseInt(id))) {
            folder = await Folder.findUnique(id, share.folder.userId);
          }
        }
      }
    }

    if (!folder) {
      return res.status(404).send('Folder not found or access denied');
    }

    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    res.attachment(`${folder.name}.zip`);

    archive.on('error', (err) => {
      throw err;
    });

    archive.pipe(res);

    const items = await Folder.getFolderContentRecursively(folder.id, folder.userId);

    for (const item of items) {
      if (process.env.MODE === 'production') {
        try {
          const response = await axios.get(item.path, { responseType: 'stream' });
          archive.append(response.data, { name: item.zipPath });
        } catch (err) {
          console.error(`Failed to add file ${item.path} to archive:`, err);
        }
      } else {
        if (existsSync(item.path)) {
          archive.file(item.path, { name: item.zipPath });
        }
      }
    }

    await archive.finalize();
  } catch (error) {
    console.error('Folder download error:', error);
    if (!res.headersSent) {
      res.status(500).send('Error downloading folder');
    }
  }
};

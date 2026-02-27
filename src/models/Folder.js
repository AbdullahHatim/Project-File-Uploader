const prisma = require('../config/db');

const Folder = {
  async create(data) {
    return await prisma.folder.create({ data });
  },

  async update(id, userId, data) {
    return await prisma.folder.update({
      where: { id: parseInt(id), userId },
      data,
    });
  },

  async findUnique(id, userId, include = {}) {
    return await prisma.folder.findUnique({
      where: { id: parseInt(id), userId },
      include,
    });
  },

  async findMany(where, orderBy = {}) {
    return await prisma.folder.findMany({
      where,
      orderBy,
    });
  },

  async delete(id, userId) {
    return await prisma.folder.delete({
      where: { id: parseInt(id), userId },
    });
  },

  async getAllFilesRecursively(folderId, userId) {
    let files = await prisma.file.findMany({
      where: { folderId, userId }
    });
    
    const subfolders = await prisma.folder.findMany({
      where: { parentId: folderId, userId }
    });
    
    for (const sub of subfolders) {
      const subFiles = await this.getAllFilesRecursively(sub.id, userId);
      files = files.concat(subFiles);
    }
    return files;
  }
};

module.exports = Folder;

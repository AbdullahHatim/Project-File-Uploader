const prisma = require('../config/db');

const File = {
  async create(data) {
    return await prisma.file.create({ data });
  },

  async findUnique(id, userId, include = {}) {
    return await prisma.file.findUnique({
      where: { id: parseInt(id), userId },
      include,
    });
  },

  async findMany(where, orderBy = {}) {
    return await prisma.file.findMany({
      where,
      orderBy,
    });
  },

  async delete(id, userId) {
    return await prisma.file.delete({
      where: { id: parseInt(id), userId },
    });
  },

  async aggregateSize(userId) {
    const result = await prisma.file.aggregate({
      where: { userId },
      _sum: { size: true }
    });
    return result._sum.size || 0;
  }
};

module.exports = File;

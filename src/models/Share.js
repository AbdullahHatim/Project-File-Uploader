const prisma = require('../config/db');

const Share = {
  async create(data) {
    return await prisma.share.create({ data });
  },

  async findUnique(id, include = {}) {
    return await prisma.share.findUnique({
      where: { id },
      include,
    });
  },

  async findMany(where, include = {}, orderBy = {}) {
    return await prisma.share.findMany({
      where,
      include,
      orderBy,
    });
  },

  async delete(id) {
    return await prisma.share.delete({
      where: { id },
    });
  }
};

module.exports = Share;

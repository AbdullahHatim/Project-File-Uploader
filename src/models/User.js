const prisma = require('../config/db');
const bcrypt = require('bcryptjs');

class User {
  static async findByEmail(email) {
    return await prisma.user.findUnique({ where: { email } });
  }

  static async findById(id) {
    return await prisma.user.findUnique({ where: { id } });
  }

  static async create(userData) {
    const { name, email, password } = userData;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    return await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword
      }
    });
  }
}

module.exports = User;

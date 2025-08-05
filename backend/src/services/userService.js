const prisma = require('../config/db');
const bcrypt = require('bcryptjs');



// Fungsi untuk membuat pengguna baru
exports.createUser = async (userData) => {
  const { username, password, role } = userData;

  // Hash password sebelum disimpan
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await prisma.user.create({
    data: {
      username,
      passwordHash,
      role,
    },
  });

  // Hapus password dari objek yang dikembalikan
  delete user.passwordHash;
  return user;
};

// Fungsi untuk mencari semua pengguna
exports.findAllUsers = async () => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      username: true,
      role: true,
      createdAt: true,
    },
  });
  return users;
};

// Fungsi untuk mencari pengguna berdasarkan ID
exports.findUserById = async (id) => {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      role: true,
      createdAt: true,
    },
  });
  return user;
};

// Fungsi untuk memperbarui pengguna
exports.updateUser = async (id, updateData) => {
  const { username, password, role } = updateData;
  const dataToUpdate = {};

  if (username) dataToUpdate.username = username;
  if (role) dataToUpdate.role = role;

  // Jika password diubah, hash password baru
  if (password) {
    const salt = await bcrypt.genSalt(10);
    dataToUpdate.passwordHash = await bcrypt.hash(password, salt);
  }

  const user = await prisma.user.update({
    where: { id },
    data: dataToUpdate,
  });

  delete user.passwordHash;
  return user;
};

// Fungsi untuk menghapus pengguna
exports.deleteUser = async (id) => {
  await prisma.user.delete({
    where: { id },
  });
  return { message: 'Pengguna berhasil dihapus.' };
};
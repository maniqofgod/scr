const crypto = require('crypto');
const prisma = require('../config/db');

exports.requestDataDeletion = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: 'Email diperlukan untuk permintaan penghapusan data.'
      });
    }

    // Cari user berdasarkan email
    const user = await prisma.user.findUnique({
      where: { email },
      include: { downloadHistory: true }
    });

    if (!user) {
      return res.status(404).json({
        message: 'Email tidak ditemukan dalam sistem kami.'
      });
    }

    // Generate token verifikasi unik
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 jam

    // Simpan token verifikasi
    await prisma.deletionRequest.create({
      data: {
        userId: user.id,
        email: user.email,
        verificationToken,
        tokenExpiry,
        status: 'PENDING'
      }
    });

    // Kirim email verifikasi (simulasi)
    console.log(`Email verifikasi dikirim ke ${email}`);
    console.log(`Token verifikasi: ${verificationToken}`);
    console.log(`Verification URL: https://bots.1337.edu.pl/verify-deletion/${verificationToken}`);

    res.json({
      success: true,
      message: 'Permintaan penghapusan data telah dikirim. Silakan cek email Anda untuk verifikasi.',
      email: email.replace(/(.{2}).*(@.*)/, '$1***$2') // Mask email untuk keamanan
    });

  } catch (error) {
    console.error('Error requesting data deletion:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan saat memproses permintaan penghapusan data.'
    });
  }
};

exports.verifyAndDeleteData = async (req, res, next) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({
        message: 'Token verifikasi diperlukan.'
      });
    }

    // Cari permintaan penghapusan berdasarkan token
    const deletionRequest = await prisma.deletionRequest.findUnique({
      where: { verificationToken: token },
      include: { user: true }
    });

    if (!deletionRequest) {
      return res.status(404).json({
        message: 'Token verifikasi tidak valid atau sudah kadaluarsa.'
      });
    }

    // Cek apakah token masih berlaku
    if (deletionRequest.tokenExpiry < new Date()) {
      return res.status(400).json({
        message: 'Token verifikasi sudah kadaluarsa. Silakan ajukan permintaan baru.'
      });
    }

    if (deletionRequest.status !== 'PENDING') {
      return res.status(400).json({
        message: 'Permintaan penghapusan sudah diproses sebelumnya.'
      });
    }

    // Update status menjadi PROCESSING
    await prisma.deletionRequest.update({
      where: { id: deletionRequest.id },
      data: { status: 'PROCESSING' }
    });

    // Hapus semua data user
    const userId = deletionRequest.userId;

    // Hapus dalam urutan yang benar (foreign key constraints)
    await prisma.downloadHistory.deleteMany({
      where: { userId }
    });

    await prisma.deletionRequest.deleteMany({
      where: { userId }
    });

    await prisma.user.delete({
      where: { id: userId }
    });

    console.log(`Data user ${deletionRequest.email} berhasil dihapus`);

    res.json({
      success: true,
      message: 'Data Anda telah berhasil dihapus dari sistem kami.'
    });

  } catch (error) {
    console.error('Error deleting user data:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan saat menghapus data.'
    });
  }
};

exports.getDeletionStatus = async (req, res, next) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        message: 'Email diperlukan.'
      });
    }

    const deletionRequest = await prisma.deletionRequest.findFirst({
      where: { email },
      orderBy: { createdAt: 'desc' }
    });

    if (!deletionRequest) {
      return res.status(404).json({
        message: 'Tidak ada permintaan penghapusan ditemukan untuk email ini.'
      });
    }

    res.json({
      status: deletionRequest.status,
      createdAt: deletionRequest.createdAt,
      completedAt: deletionRequest.completedAt
    });

  } catch (error) {
    console.error('Error getting deletion status:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan saat mengambil status penghapusan.'
    });
  }
};